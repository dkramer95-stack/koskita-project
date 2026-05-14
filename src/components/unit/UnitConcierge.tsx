import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

interface Props {
  unitId: string;
  unitName: string;
}

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/unit-concierge`;

const SUGGESTIONS = [
  "Apa saja fasilitasnya?",
  "Berapa total 6 bulan?",
  "Apakah dekat MRT?",
];

export function UnitConcierge({ unitId, unitName }: Props) {
  const [open, setOpen] = useState(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: FN_URL,
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: { messages, unitId, ...(body ?? {}) },
        }),
      }),
    [unitId],
  );

  const { messages, sendMessage, status, error } = useChat({
    id: `unit-${unitId}`,
    transport,
  });

  if (!open) {
    return (
      <Button
        variant="outline"
        className="w-full justify-start gap-2 text-sm font-semibold"
        onClick={() => setOpen(true)}
      >
        <MessageSquare className="h-4 w-4 text-primary" />
        Tanya tentang kos ini
      </Button>
    );
  }

  const isLoading = status === "submitted" || status === "streaming";

  const handleSubmit = (msg: PromptInputMessage) => {
    const text = msg.text?.trim();
    if (!text) return;
    sendMessage({ text });
  };

  return (
    <Card className="border-primary/30">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base">Tanya tentang {unitName}</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setOpen(false)}
          aria-label="Close concierge"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <Conversation className="max-h-72 rounded-xl border bg-card/40">
          <ConversationContent>
            {messages.length === 0 ? (
              <div className="flex flex-col gap-2 p-2">
                <p className="text-xs text-muted-foreground">
                  Tanya apa saja soal kos ini — fasilitas, harga, lokasi.
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => sendMessage({ text: s })}
                      className="rounded-full border border-primary/30 px-3 py-1 text-xs text-primary hover:bg-primary/10"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent
                    className={
                      m.role === "user"
                        ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                        : "bg-transparent px-0"
                    }
                  >
                    {m.parts.map((part, i) => {
                      if (part.type === "text") {
                        return m.role === "assistant" ? (
                          <MessageResponse key={i}>{part.text}</MessageResponse>
                        ) : (
                          <span key={i} className="whitespace-pre-wrap">
                            {part.text}
                          </span>
                        );
                      }
                      return null;
                    })}
                  </MessageContent>
                </Message>
              ))
            )}

            {status === "submitted" && (
              <Message from="assistant">
                <MessageContent className="bg-transparent px-0">
                  <Shimmer>...</Shimmer>
                </MessageContent>
              </Message>
            )}

            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                Gagal terhubung. Coba lagi.
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea placeholder="Tulis pertanyaan..." />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={isLoading} />
          </PromptInputFooter>
        </PromptInput>
      </CardContent>
    </Card>
  );
}
