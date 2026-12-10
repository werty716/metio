import { Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MessageReply } from '../types';

interface ComposerProps {
  chatId: string;
  replyTo: MessageReply | null;
  onCancelReply: () => void;
  onSend: (text: string) => void;
}

export function Composer({
  chatId,
  replyTo,
  onCancelReply,
  onSend,
}: ComposerProps) {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(`metio:draft:${chatId}`) ?? '';
    } catch {
      return '';
    }
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      if (text) localStorage.setItem(`metio:draft:${chatId}`, text);
      else localStorage.removeItem(`metio:draft:${chatId}`);
    } catch {
      // localStorage can be unavailable in private mode
    }
  }, [chatId, text]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`;
  }, [text]);

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText('');
    try {
      localStorage.removeItem(`metio:draft:${chatId}`);
    } catch {
      // ignore
    }
    textareaRef.current?.focus();
  };

  return (
    <div className="composer-wrap">
      {replyTo && (
        <div className="composer__reply">
          <div>
            <span>Ответ · {replyTo.name}</span>
            <p>{replyTo.text}</p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--tiny"
            onClick={onCancelReply}
            aria-label="Отменить ответ"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="composer">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Написать сообщение…"
          maxLength={4000}
          aria-label="Сообщение"
        />
        <button
          type="button"
          className="composer__send"
          onClick={submit}
          disabled={!text.trim()}
          aria-label="Отправить"
        >
          <Send size={20} />
        </button>
      </div>

      {text.length > 3600 && (
        <div className="composer__counter">{text.length}/4000</div>
      )}
    </div>
  );
}
