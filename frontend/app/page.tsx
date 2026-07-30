"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

type SpeechRecognitionConstructor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

type SpeechRecognitionEvent = {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
    length: number;
  };
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const initialMessages: Message[] = [
  {
    id: 1,
    role: "assistant",
    content:
      "Bonsoir. Je suis The Fliss, votre majordome virtuel. Comment puis-je vous assister ?",
  },
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState("En attente");
  const recognitionRef = useRef<InstanceType<SpeechRecognitionConstructor> | null>(
    null,
  );

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("Reconnaissance vocale indisponible");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "fr-FR";

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript.trim();

      setInput(transcript);
      setStatus(`Entendu : ${transcript}`);

      if (transcript.toLowerCase().includes("the fliss")) {
        speak("Je vous écoute. Que puis-je faire pour vous ?");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setStatus("En attente");
    };

    recognition.onerror = () => {
      setIsListening(false);
      setStatus("Erreur du microphone");
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      window.speechSynthesis.cancel();
    };
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    utterance.rate = 0.96;
    utterance.pitch = 0.85;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setStatus("The Fliss vous répond");
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setStatus("En attente");
    };

    window.speechSynthesis.speak(utterance);
  }

  function toggleMicrophone() {
    if (!recognitionRef.current) {
      setStatus("Microphone non pris en charge");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
      setStatus('Dites : "The Fliss"');
    } catch {
      setStatus("Le microphone est déjà actif");
    }
  }

  function generateResponse(question: string) {
    const normalized = question.toLowerCase();

    if (normalized.includes("bonjour") || normalized.includes("bonsoir")) {
      return "Bonsoir. Je suis à votre entière disposition.";
    }

    if (normalized.includes("qui es-tu")) {
      return "Je suis The Fliss, votre assistant virtuel personnel.";
    }

    if (normalized.includes("heure")) {
      return `Il est actuellement ${new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })}.`;
    }

    return `J'ai bien reçu votre demande : « ${question} ». La connexion à l'intelligence artificielle sera ajoutée à la prochaine étape.`;
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const question = input.trim();
    if (!question) return;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: question,
    };

    const response = generateResponse(question);

    const assistantMessage: Message = {
      id: Date.now() + 1,
      role: "assistant",
      content: response,
    };

    setMessages((current) => [...current, userMessage, assistantMessage]);
    setInput("");
    speak(response);
  }

  return (
    <main className="min-h-screen bg-[#050607] text-white">
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(100,116,139,0.18),_transparent_42%)]">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-4 lg:px-10">
          <div>
            <p className="text-xs uppercase tracking-[0.45em] text-slate-400">
              Assistant personnel
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[0.2em]">
              THE FLISS
            </h1>
          </div>

          <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isListening
                  ? "animate-pulse bg-red-400"
                  : isSpeaking
                    ? "animate-pulse bg-cyan-300"
                    : "bg-emerald-400"
              }`}
            />
            <span className="text-sm text-slate-300">{status}</span>
          </div>
        </header>

        <div className="grid min-h-[calc(100vh-81px)] grid-cols-1 lg:grid-cols-[280px_1fr_420px]">
          <aside className="hidden border-r border-white/10 p-6 lg:flex lg:flex-col">
            <nav className="space-y-3">
              {["Accueil", "Conversations", "Commandes vocales", "Réglages"].map(
                (item, index) => (
                  <button
                    key={item}
                    type="button"
                    className={`w-full rounded-xl px-4 py-3 text-left text-sm transition ${
                      index === 0
                        ? "border border-white/10 bg-white/10 text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}
            </nav>

            <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-sm font-medium">Activation vocale</p>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Cliquez sur le microphone puis prononcez « The Fliss ».
              </p>
            </div>
          </aside>

          <section className="flex min-h-[580px] items-center justify-center p-6">
            <div className="relative flex w-full max-w-xl flex-col items-center">
              <div
                className={`absolute inset-10 rounded-full blur-3xl transition ${
                  isSpeaking
                    ? "bg-cyan-400/20"
                    : isListening
                      ? "bg-red-400/20"
                      : "bg-slate-400/10"
                }`}
              />

              <div
                className={`relative overflow-hidden rounded-[2.5rem] border bg-black/40 p-2 shadow-2xl transition-all duration-500 ${
                  isSpeaking
                    ? "scale-[1.02] border-cyan-300/50 shadow-cyan-400/10"
                    : isListening
                      ? "border-red-300/40 shadow-red-400/10"
                      : "border-white/15"
                }`}
              >
                <img
                  src="/avatar.jpg"
                  alt="Avatar virtuel de The Fliss"
                  className={`h-[480px] w-[360px] rounded-[2rem] object-cover object-top transition duration-500 ${
                    isSpeaking ? "scale-[1.015]" : "scale-100"
                  }`}
                />

                <div className="absolute inset-x-5 bottom-5 rounded-2xl border border-white/10 bg-black/70 p-4 backdrop-blur-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold tracking-wide">The Fliss</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Majordome virtuel intelligent
                      </p>
                    </div>

                    <div className="flex h-9 items-end gap-1">
                      {[12, 22, 16, 28, 18].map((height, index) => (
                        <span
                          key={index}
                          className={`w-1 rounded-full bg-white/70 ${
                            isSpeaking ? "animate-pulse" : ""
                          }`}
                          style={{ height }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleMicrophone}
                className={`relative mt-8 flex h-16 w-16 items-center justify-center rounded-full border transition-all ${
                  isListening
                    ? "scale-110 border-red-300/60 bg-red-500/20 shadow-lg shadow-red-500/20"
                    : "border-white/15 bg-white/10 hover:scale-105 hover:bg-white/15"
                }`}
                aria-label="Activer ou désactiver le microphone"
              >
                <span className="text-2xl">{isListening ? "■" : "🎙️"}</span>
              </button>

              <p className="mt-3 text-center text-sm text-slate-400">
                {isListening
                  ? "Je vous écoute…"
                  : "Touchez le microphone pour parler"}
              </p>
            </div>
          </section>

          <section className="flex min-h-[520px] flex-col border-t border-white/10 bg-black/20 p-5 lg:border-l lg:border-t-0">
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Conversation</h2>
              <p className="mt-1 text-sm text-slate-500">
                Discutez avec votre majordome virtuel
              </p>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      message.role === "user"
                        ? "rounded-br-sm bg-white text-black"
                        : "rounded-bl-sm border border-white/10 bg-white/5 text-slate-200"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={sendMessage}
              className="mt-5 flex gap-2 rounded-2xl border border-white/10 bg-white/5 p-2"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Écrivez votre demande…"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600"
              />

              <button
                type="submit"
                className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-slate-200"
              >
                Envoyer
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}