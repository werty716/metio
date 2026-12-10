import {
  Check,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { formatDuration } from '../lib/format';
import { useApp } from '../store/AppStore';
import { Avatar } from './Avatar';

export function CallOverlay() {
  const {
    me,
    activeCall,
    acceptCall,
    declineCall,
    endCall,
  } = useApp();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setMuted(false);
    setSpeaker(true);
    setSeconds(0);
  }, [activeCall?.chat.id, activeCall?.direction]);

  useEffect(() => {
    if (!activeCall || activeCall.phase !== 'active') return;
    const update = () =>
      setSeconds(
        Math.max(0, Math.floor((Date.now() - activeCall.startedAt) / 1000)),
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeCall]);

  useEffect(() => {
    if (!activeCall) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (
        activeCall.phase === 'ringing' &&
        activeCall.direction === 'incoming'
      ) {
        declineCall();
      } else {
        endCall();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeCall, declineCall, endCall]);

  if (!activeCall) return null;

  const other =
    activeCall.chat.members.find((member) => member.id !== me.id) ??
    activeCall.chat.members[0];
  const incoming = activeCall.direction === 'incoming';

  const status =
    activeCall.phase === 'ringing'
      ? incoming
        ? 'Входящий звонок'
        : 'Вызов…'
      : activeCall.phase === 'active'
        ? 'Звонок идёт'
        : 'Звонок завершён';

  return (
    <div
      className="call-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Голосовой звонок"
    >
      <div className="call-card">
        <div
          className={cn(
            'call-avatar',
            activeCall.phase === 'ringing' && 'call-avatar--ringing',
          )}
        >
          <Avatar user={other} size={120} />
        </div>

        <div className="call-card__name">{other.name}</div>
        <div className="call-card__status">{status}</div>

        {activeCall.phase === 'active' && (
          <div className="call-card__timer">{formatDuration(seconds)}</div>
        )}

        {activeCall.phase === 'ended' && (
          <div className="call-card__ended">
            <Check size={18} />
            Завершено
          </div>
        )}

        <div className="call-actions">
          {activeCall.phase === 'ringing' && incoming && (
            <>
              <button
                type="button"
                className="call-btn call-btn--end"
                onClick={declineCall}
                aria-label="Отклонить звонок"
                title="Отклонить"
              >
                <PhoneOff size={24} />
              </button>
              <button
                type="button"
                className="call-btn call-btn--accept"
                onClick={acceptCall}
                aria-label="Принять звонок"
                title="Принять"
              >
                <Phone size={24} />
              </button>
            </>
          )}

          {activeCall.phase === 'active' && (
            <>
              <button
                type="button"
                className={cn('call-btn', muted && 'call-btn--active')}
                onClick={() => setMuted((value) => !value)}
                aria-label={muted ? 'Включить микрофон' : 'Выключить микрофон'}
                title={muted ? 'Включить микрофон' : 'Выключить микрофон'}
              >
                {muted ? <MicOff size={22} /> : <Mic size={22} />}
              </button>
              <button
                type="button"
                className={cn('call-btn', speaker && 'call-btn--active')}
                onClick={() => setSpeaker((value) => !value)}
                aria-label="Динамик"
                title="Динамик"
              >
                {speaker ? <Volume2 size={22} /> : <VolumeX size={22} />}
              </button>
              <button
                type="button"
                className="call-btn call-btn--end"
                onClick={endCall}
                aria-label="Завершить звонок"
                title="Завершить"
              >
                <PhoneOff size={24} />
              </button>
            </>
          )}

          {activeCall.phase === 'ringing' && !incoming && (
            <button
              type="button"
              className="call-btn call-btn--end"
              onClick={endCall}
              aria-label="Отменить звонок"
              title="Отменить"
            >
              <PhoneOff size={24} />
            </button>
          )}
        </div>

        <div className="call-card__hint">
          Демо-режим · реальный WebRTC в Спринте 4
        </div>
      </div>
    </div>
  );
}
