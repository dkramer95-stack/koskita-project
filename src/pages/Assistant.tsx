import { useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Helmet } from "react-helmet-async";
import { Navbar } from "@/components/layout/Navbar";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { SearchResultCard } from "@/components/search/SearchResultCard";
import { useLanguage } from "@/i18n/LanguageContext";
import mascot from "@/assets/assistant-mascot.png";

type SearchUnit = {
  id: string;
  name: string;
  room_type: string;
  price_monthly: number;
  size_sqm: number | null;
  status: string;
  photos: string[] | null;
  amenities: string[] | null;
  building: {
    id: string;
    name: string;
    address: string;
    neighborhood: string | null;
    photos: string[] | null;
  };
};

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/assistant-chat`;

export default function Assistant() {
  const { t, formatCurrency } = useLanguage();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: FN_URL }),
  });

  // Keep textarea focused
  useEffect(() => {
    textareaRef.current?.focus();
  }, [status]);

  const handleSubmit = (msg: PromptInputMessage) => {
    const text = msg.text?.trim();
    if (!text) return;
    sendMessage({ text });
  };

  const sendSuggestion = (text: string) => {
    sendMessage({ text });
  };

  const isLoading = status === "submitted" || status === "streaming";

  const suggestions = [
    t("assistant.suggest.search"),
    t("assistant.suggest.neighborhood"),
    t("assistant.suggest.owner"),
    t("assistant.suggest.faq"),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Helmet>
        <title>{t("assistant.title")} – KosKita</title>
        <meta name="description" content={t("assistant.subtitle")} />
      </Helmet>
      <Navbar />

      <main className="container mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <header className="mb-4 flex items-center gap-3">
          <img
            src={mascot}
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 rounded-xl object-contain"
            loading="lazy"
          />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{t("assistant.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("assistant.subtitle")}</p>
          </div>
        </header>

        <Conversation className="flex-1 rounded-2xl border bg-card/40">
          <ConversationContent>
            {messages.length === 0 ? (
              <ConversationEmptyState
                icon={
                  <img
                    src={mascot}
                    alt=""
                    width={64}
                    height={64}
                    className="h-16 w-16 object-contain"
                    loading="lazy"
                  />
                }
                title={t("assistant.empty.title")}
                description={t("assistant.empty.subtitle")}
              >
                <div className="mt-2 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => sendSuggestion(s)}
                      className="rounded-xl border bg-background px-3 py-2 text-left text-sm text-foreground transition-colors hover:border-primary hover:bg-accent/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </ConversationEmptyState>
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
                      // Render listing cards inline when search_units returned results.
                      if (
                        part.type === "tool-search_units" &&
                        (part as any).state === "output-available"
                      ) {
                        const output = (part as any).output as
                          | { units?: SearchUnit[] }
                          | undefined;
                        const units = output?.units ?? [];
                        if (units.length === 0) return null;
                        return (
                          <div key={i} className="mt-2 grid gap-3 sm:grid-cols-2">
                            {units.map((u) => (
                              <SearchResultCard
                                key={u.id}
                                unit={u}
                                building={u.building}
                                formatCurrency={formatCurrency}
                                t={t}
                              />
                            ))}
                          </div>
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
                  <Shimmer>{t("assistant.thinking")}</Shimmer>
                </MessageContent>
              </Message>
            )}

            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {t("assistant.error")}
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <div className="mt-4">
          <PromptInput onSubmit={handleSubmit}>
            <PromptInputTextarea
              ref={textareaRef}
              placeholder={t("assistant.placeholder")}
              autoFocus
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit status={status} disabled={isLoading} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </main>
    </div>
  );
}
