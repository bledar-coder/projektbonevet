import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  MessageCircle,
  MessagesSquare,
  RefreshCw,
  Send,
  Tag
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import {
  dayKey,
  dayLabel,
  formatPrice,
  formatTime,
  timeAgo
} from '../lib/format.js';
import Avatar from '../components/Avatar.jsx';
import ListingImage from '../components/ListingImage.jsx';

const POLL_MESSAGES_MS = 4000;
const POLL_CONVERSATIONS_MS = 15000;

function ConversationSkeleton() {
  return (
    <div className="conv-skeleton" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="conv-skeleton-row">
          <div className="skeleton skeleton-avatar-lg" />
          <div className="conv-skeleton-lines">
            <div className="skeleton skeleton-line w-60" />
            <div className="skeleton skeleton-line w-90" />
            <div className="skeleton skeleton-line w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MessagesPage() {
  usePageTitle('Messages');
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const listingParam = Number(searchParams.get('listing')) || 0;
  const otherParam = Number(searchParams.get('other')) || 0;
  const hasActive = listingParam > 0 && otherParam > 0;
  const activeKey = hasActive ? `${listingParam}:${otherParam}` : '';

  const [conversations, setConversations] = useState({
    loading: true,
    error: null,
    items: []
  });
  const [activeListing, setActiveListing] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgState, setMsgState] = useState({ loading: false, error: null });
  const [msgTick, setMsgTick] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);
  const textareaRef = useRef(null);
  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;

  const loadConversations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setConversations((prev) => ({ ...prev, loading: true, error: null }));
    }

    try {
      const items = await api('/conversations');
      setConversations({ loading: false, error: null, items });
    } catch (err) {
      if (!silent) {
        setConversations({ loading: false, error: err.message, items: [] });
      }
    }
  }, []);

  // Load conversations on mount and refresh them periodically while the page is open.
  useEffect(() => {
    loadConversations();

    const timer = setInterval(() => {
      if (!document.hidden) loadConversations({ silent: true });
    }, POLL_CONVERSATIONS_MS);

    return () => clearInterval(timer);
  }, [loadConversations, user?.id]);

  // Load the listing shown in the chat header / context bar.
  useEffect(() => {
    if (!hasActive) {
      setActiveListing(null);
      return undefined;
    }

    let cancelled = false;
    setActiveListing((prev) => (prev && prev.id === listingParam ? prev : null));

    api(`/listings/${listingParam}`)
      .then((data) => {
        if (!cancelled) setActiveListing(data);
      })
      .catch(() => {
        if (!cancelled) setActiveListing(null);
      });

    return () => {
      cancelled = true;
    };
  }, [hasActive, listingParam, user?.id]);

  // Load the active conversation's messages and poll for new ones.
  useEffect(() => {
    if (!hasActive) {
      setMessages([]);
      setMsgState({ loading: false, error: null });
      return undefined;
    }

    let cancelled = false;

    setMessages([]);
    setDraft('');
    setMsgState({ loading: true, error: null });

    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const loadMessages = async (initial) => {
      try {
        const data = await api(
          `/messages?listing_id=${listingParam}&other_id=${otherParam}`
        );
        if (cancelled) return;

        setMessages((prev) => {
          const unchanged =
            prev.length === data.length &&
            (prev.length === 0 ||
              prev[prev.length - 1]?.id === data[data.length - 1]?.id);
          return unchanged ? prev : data;
        });
        setMsgState({ loading: false, error: null });
      } catch (err) {
        if (cancelled) return;

        // 403 means this conversation has no messages yet (brand-new chat).
        if (err.status === 403 || err.status === 404) {
          setMessages([]);
          setMsgState({ loading: false, error: null });
        } else if (initial) {
          setMsgState({ loading: false, error: err.message });
        }
      }
    };

    loadMessages(true);

    const timer = setInterval(() => {
      if (!document.hidden) loadMessages(false);
    }, POLL_MESSAGES_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [hasActive, listingParam, otherParam, msgTick]);

  // Keep the message list scrolled to the newest message.
  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, msgState.loading, activeKey]);

  const storedConversation = useMemo(
    () =>
      hasActive
        ? conversations.items.find(
            (item) =>
              item.listing_id === listingParam && item.other_id === otherParam
          ) || null
        : null,
    [conversations.items, hasActive, listingParam, otherParam]
  );

  const listingDetail =
    activeListing && activeListing.id === listingParam ? activeListing : null;

  const active = useMemo(() => {
    if (!hasActive) return null;
    if (storedConversation) return storedConversation;

    // Brand-new conversation started from a listing page (no messages yet).
    const otherName =
      listingDetail &&
      user &&
      listingDetail.user_id === otherParam &&
      listingDetail.user_id !== user.id
        ? listingDetail.seller_name
        : 'Conversation';

    return {
      listing_id: listingParam,
      other_id: otherParam,
      listing_title: listingDetail?.title || 'Listing',
      other_name: otherName,
      last_body: '',
      last_at: null
    };
  }, [hasActive, storedConversation, listingDetail, listingParam, otherParam, user]);

  const renderedMessages = useMemo(() => {
    const output = [];
    let lastDay = '';

    messages.forEach((message) => {
      const key = dayKey(message.created_at);
      if (key && key !== lastDay) {
        output.push({
          type: 'day',
          key: `day-${key}-${message.id}`,
          label: dayLabel(message.created_at)
        });
        lastDay = key;
      }
      output.push({ type: 'message', key: message.id, message });
    });

    return output;
  }, [messages]);

  const openConversation = (conversation) => {
    setSearchParams({
      listing: String(conversation.listing_id),
      other: String(conversation.other_id)
    });
  };

  const closeConversation = () => {
    setSearchParams({});
  };

  const autoGrow = (element) => {
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = Math.min(element.scrollHeight, 140) + 'px';
  };

  const handleSend = async (event) => {
    event?.preventDefault();

    const text = draft.trim();
    if (!text || sending || !hasActive) return;

    if (text.length > 1000) {
      toast.error('Message must be 1 to 1000 characters');
      return;
    }

    const sendingKey = activeKey;
    setSending(true);

    try {
      const saved = await api('/messages', {
        method: 'POST',
        body: {
          listing_id: listingParam,
          receiver_id: otherParam,
          body: text
        }
      });

      if (activeKeyRef.current === sendingKey) {
        setMessages((prev) =>
          prev.some((message) => message.id === saved.id)
            ? prev
            : [...prev, saved]
        );
        setDraft('');
        setMsgState((prev) => ({ ...prev, error: null }));

        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.focus();
        }
      }

      loadConversations({ silent: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleDraftKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const activeFirstName = active?.other_name?.split(' ')[0] || 'them';

  return (
    <div className="page messages-page">
      <div className="container">
        <div className="page-head page-head-tight">
          <span className="eyebrow eyebrow-plain">
            <MessageCircle size={14} aria-hidden="true" /> Inbox
          </span>
          <h1>Messages</h1>
          <p>Chat with buyers and sellers about listings.</p>
        </div>

        <div className={`chat-shell${hasActive ? ' has-active' : ''}`}>
          <aside className="chat-sidebar" aria-label="Conversations">
            {conversations.loading ? (
              <ConversationSkeleton />
            ) : conversations.error ? (
              <div className="chat-sidebar-state">
                <AlertCircle size={24} aria-hidden="true" />
                <strong>Couldn't load conversations</strong>
                <p>{conversations.error}</p>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => loadConversations()}
                >
                  <RefreshCw size={14} /> Retry
                </button>
              </div>
            ) : conversations.items.length === 0 ? (
              <div className="chat-sidebar-state">
                <MessagesSquare size={26} aria-hidden="true" />
                <strong>No conversations yet</strong>
                <p>
                  When you message a seller or someone messages you, it will
                  show up here.
                </p>
                <Link to="/browse" className="btn btn-sm btn-outline">
                  Browse listings
                </Link>
              </div>
            ) : (
              <ul className="conv-list">
                {conversations.items.map((conversation) => {
                  const isActive =
                    conversation.listing_id === listingParam &&
                    conversation.other_id === otherParam;

                  return (
                    <li key={`${conversation.listing_id}:${conversation.other_id}`}>
                      <button
                        type="button"
                        className={`conv-item${isActive ? ' is-active' : ''}`}
                        onClick={() => openConversation(conversation)}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <Avatar name={conversation.other_name} size="md" />
                        <span className="conv-main">
                          <span className="conv-top">
                            <strong>{conversation.other_name}</strong>
                            <time dateTime={conversation.last_at}>
                              {timeAgo(conversation.last_at)}
                            </time>
                          </span>
                          <span className="conv-listing">
                            <Tag size={12} aria-hidden="true" />
                            {conversation.listing_title}
                          </span>
                          <span className="conv-preview">
                            {conversation.last_body}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <section className="chat-main" aria-label="Conversation">
            {!hasActive || !active ? (
              <div className="chat-placeholder">
                <div className="chat-placeholder-icon" aria-hidden="true">
                  <MessageCircle size={30} />
                </div>
                <h2>Select a conversation</h2>
                <p>
                  Choose a chat from the list, or start a new one from any
                  listing page.
                </p>
                <Link to="/browse" className="btn btn-outline">
                  Browse listings
                </Link>
              </div>
            ) : (
              <>
                <header className="chat-header">
                  <button
                    type="button"
                    className="chat-back"
                    onClick={closeConversation}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={19} />
                  </button>
                  <Avatar name={active.other_name} size="md" />
                  <div className="chat-header-info">
                    <strong>{active.other_name}</strong>
                    <span>{active.listing_title}</span>
                  </div>
                </header>

                {listingDetail && (
                  <Link
                    to={`/listings/${listingDetail.id}`}
                    className="chat-listing-bar"
                  >
                    <span className="chat-listing-thumb">
                      <ListingImage listing={listingDetail} iconSize={20} />
                    </span>
                    <span className="chat-listing-text">
                      <strong>{listingDetail.title}</strong>
                      <span>
                        {formatPrice(listingDetail.price)} ·{' '}
                        {listingDetail.sold ? 'Sold' : 'Available'}
                      </span>
                    </span>
                    <ExternalLink size={16} aria-hidden="true" />
                  </Link>
                )}

                <div
                  className="chat-messages"
                  ref={listRef}
                  aria-live="polite"
                >
                  {msgState.loading ? (
                    <div className="chat-loading" role="status">
                      <span className="spinner" aria-hidden="true" />
                      <span className="sr-only">Loading messages…</span>
                    </div>
                  ) : msgState.error ? (
                    <div className="chat-inline-error" role="alert">
                      <AlertCircle size={18} aria-hidden="true" />
                      <span>{msgState.error}</span>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setMsgTick((value) => value + 1)}
                      >
                        Retry
                      </button>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="chat-empty">
                      <span className="chat-empty-icon" aria-hidden="true">
                        <MessageCircle size={24} />
                      </span>
                      <strong>Start the conversation</strong>
                      <p>
                        Ask {activeFirstName} if “{active.listing_title}” is
                        still available.
                      </p>
                    </div>
                  ) : (
                    renderedMessages.map((item) => {
                      if (item.type === 'day') {
                        return (
                          <div key={item.key} className="chat-day">
                            <span>{item.label}</span>
                          </div>
                        );
                      }

                      const message = item.message;
                      const mine = message.sender_id === user.id;

                      return (
                        <div
                          key={item.key}
                          className={`msg-row${mine ? ' mine' : ''}`}
                        >
                          {!mine && (
                            <Avatar name={active.other_name} size="xs" />
                          )}
                          <div className={`msg-bubble${mine ? ' mine' : ''}`}>
                            <p>{message.body}</p>
                            <time dateTime={message.created_at}>
                              {formatTime(message.created_at)}
                            </time>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form className="chat-composer" onSubmit={handleSend}>
                  <label htmlFor="chat-input" className="sr-only">
                    Message
                  </label>
                  <textarea
                    id="chat-input"
                    ref={textareaRef}
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      autoGrow(event.target);
                    }}
                    onKeyDown={handleDraftKeyDown}
                    placeholder={`Message ${activeFirstName}…`}
                    rows={1}
                    maxLength={1000}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary chat-send"
                    disabled={!draft.trim() || sending}
                    aria-label="Send message"
                  >
                    {sending ? (
                      <span className="spinner spinner-sm" aria-hidden="true" />
                    ) : (
                      <Send size={18} />
                    )}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
