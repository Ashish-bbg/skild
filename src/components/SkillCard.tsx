import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  MessageSquare,
} from "lucide-react";
import { usePostHog } from "@posthog/react";
import { useState } from "react";

const isPostHogConfigured = Boolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim(),
);

const SkillCard = ({
  id,
  authEmail,
  category,
  createdAt,
  description,
  installCommand,
  tags,
  title,
}: SkillsRecord) => {
  const [copied, setCopied] = useState(false);
  const posthog = usePostHog();

  const handleOpen = (source: "overlay" | "title" | "open_button") => {
    if (isPostHogConfigured) {
      posthog.capture("skill_opened", {
        skill_id: id,
        skill_title: title,
        skill_category: category,
        source,
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(installCommand);
      if (isPostHogConfigured) {
        posthog.capture("skill_install_command_copied", {
          skill_id: id,
          skill_title: title,
          skill_category: category,
        });
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <article className="skill-card">
      <Link
        to="/skills"
        tabIndex={-1}
        aria-label={`Open ${title}`}
        className="overlay"
        onClick={() => handleOpen("overlay")}
      />
      <div className="chrome">
        <div className="chrome-bar">
          <div className="lights">
            <div className="light red" />
            <div className="light amber" />
            <div className="light green" />
          </div>
          <div className="host">registry.sh</div>
        </div>
      </div>

      <div className="body">
        <div className="meta">
          <div className="author">
            <img src="/logo512.png" alt="author avatar" className="avatar" />
            <div className="author-copy">
              <p>Adrian</p>
              <p>
                {createdAt
                  ? new Date(createdAt as string).toLocaleDateString()
                  : "Unknown date"}
              </p>
            </div>
          </div>
          <p className="category">{category}</p>
        </div>

        <div className="summary">
          <Link
            to="/skills"
            className="title-link"
            onClick={() => handleOpen("title")}
          >
            <h3>{title}</h3>
          </Link>

          <p>{description}</p>
        </div>

        <div className="command">
          <div className="command-copy">
            <span>{">_"}</span>
            <p>{installCommand}</p>
          </div>
          <button
            type="button"
            className="copy"
            onClick={handleCopy}
            aria-label="Copy install command"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>

        <div className="footer">
          <div className="stat">
            <button type="button" className="upvote" disabled>
              <ArrowUp size={16} fill="currentColor" />
              <span>{tags.length}</span>
            </button>

            <div className="comments">
              <MessageSquare size={14} />
              <span>{authEmail ? 1 : 0}</span>
            </div>
          </div>

          <div className="actions">
            <Link
              to="/skills"
              className="open"
              title={`Open ${title}`}
              onClick={() => handleOpen("open_button")}
            >
              <span>Open</span>
              <ArrowUpRight size={14} />
            </Link>

            <button
              type="button"
              className="save"
              aria-label="Saved state"
              disabled
            >
              <Bookmark size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default SkillCard;
