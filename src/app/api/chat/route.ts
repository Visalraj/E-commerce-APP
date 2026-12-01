import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { auth } from "@/app/auth";
import connectDB from "@/library/db";

import openai from "@/app/lib/ai/openai";
import instructions from "@/app/lib/ai/instructions";

import { chatbotTools, executeChatbotTool } from "@/app/lib/ai/tools";

import Chat from "@/models/chat";

const COOKIE_NAME = "chat_session";
const MAX_ITERATIONS = 5;
const MAX_MESSAGE_LENGTH = 2000;

export async function POST(request: NextRequest) {
    try {
        // 1. Validate request

        const body = await request.json();
        const message = body.message;

        if (typeof message !== "string" || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
            return NextResponse.json({ error: "Please provide a valid message." }, { status: 400 });
        }

        // 2. Identify authenticated customer

        const session = await auth();

        const userId = typeof session?.user?.id === "string" ? session.user.id : null;

        // 3. Identify chat session

        let sessionId = request.cookies.get(COOKIE_NAME)?.value;

        const isNewSession = !sessionId;

        if (!sessionId) {
            sessionId = randomUUID();
        }

        // 4. Connect to MongoDB

        await connectDB();

        // 5. Retrieve or create conversation

        let chat = await Chat.findOne({
            sessionId,
            userId,
        });

        if (!chat) {
            chat = new Chat({
                sessionId,
                userId,
                messages: [],
            });
        }

        // 6. Prepare conversation history

        const history = chat.messages.slice(-10).map((item: { role: string; content: string }) => ({
            role: item.role as "user" | "assistant",
            content: item.content,
        }));

        const input: any[] = [
            ...history,
            {
                role: "user",
                content: message.trim(),
            },
        ];

        // 7. Send initial request to OpenAI

        let response = await openai.responses.create({
            model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
            instructions,
            input,
            tools: chatbotTools as any,
        });

        // 8. Execute AI tool calls

        let iterations = 0;

        while (iterations < MAX_ITERATIONS) {
            const functionCalls = response.output.filter((item) => item.type === "function_call");

            if (functionCalls.length === 0) {
                break;
            }

            const toolOutputs = [];

            for (const call of functionCalls) {
                if (call.type !== "function_call") {
                    continue;
                }

                try {
                    const args = JSON.parse(call.arguments);

                    const result = await executeChatbotTool(call.name, args, userId);

                    toolOutputs.push({
                        type: "function_call_output" as const,
                        call_id: call.call_id,
                        output: JSON.stringify(result),
                    });
                } catch (error) {
                    console.error("Tool execution error:", error);

                    toolOutputs.push({
                        type: "function_call_output" as const,
                        call_id: call.call_id,
                        output: JSON.stringify({
                            error: "Unable to retrieve the requested information.",
                        }),
                    });
                }
            }

            // Keep only function calls from the previous response.
            // Do not pass unrelated response output types back as input.

            const functionCallInputs = functionCalls.map((call) => ({
                type: "function_call" as const,
                call_id: call.call_id,
                name: call.name,
                arguments: call.arguments,
            }));

            input.push(...functionCallInputs, ...toolOutputs);

            // Send tool results back to OpenAI

            response = await openai.responses.create({
                model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
                instructions,
                input,
                tools: chatbotTools as any,
            });

            iterations++;
        }

        // 9. Get final AI response

        const assistantMessage = response.output_text || "Sorry, I couldn't generate a response. Please try again.";

        // 10. Save conversation in MongoDB

        chat.messages.push(
            {
                role: "user",
                content: message.trim(),
            },
            {
                role: "assistant",
                content: assistantMessage,
            },
        );

        await chat.save();

        // 11. Return response

        const result = NextResponse.json({
            success: true,
            message: assistantMessage,
            chatId: chat._id.toString(),
        });

        if (isNewSession) {
            result.cookies.set(COOKIE_NAME, sessionId, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
                maxAge: 60 * 60 * 24 * 30,
            });
        }

        return result;
    } catch (error) {
        console.error("Chat API error:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Something went wrong. Please try again.",
            },
            { status: 500 },
        );
    }
}
