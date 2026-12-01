import mongoose, { Schema } from "mongoose";

const MessageSchema = new Schema(
    {
        role: {
            type: String,
            enum: ["user", "assistant"],
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
    },
    { timestamps: true },
);

const ChatSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            default: null,
        },
        sessionId: {
            type: String,
            required: true,
        },
        messages: [MessageSchema],
    },
    { timestamps: true },
);

const Chat = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);

export default Chat;
