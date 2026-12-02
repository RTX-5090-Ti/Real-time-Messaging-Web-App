import "./CustomAppearanceEditor.css";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import { createCustomPreview } from "../../appearance/customPreview.js";

const conversations = [
  { name: "Alex Morgan", initials: "AM", text: "See you soon!", online: true },
  { name: "Design team", initials: "DT", text: "A little inspiration", group: true },
  { name: "Jamie Lee", initials: "JL", text: "Thanks for sharing", online: false },
];

export default function ThemeLivePreview({ theme, previewVariables, className = "" }) {
  return <figure className={`cte-preview ${className}`} aria-label="Live Preview" style={previewVariables ?? createCustomPreview(theme)}>
    <figcaption className="cte-preview-label">Live Preview <span>Sample conversation</span></figcaption>
    <div className="cte-app">
      <div className="cte-nav cte-glass">
        <span className="cte-avatar">YO</span>
        <span className="cte-nav-selected"><CustomThemeIcon name="chat" /><small>Chats</small></span>
        <span><CustomThemeIcon name="people" /><small>Friends</small></span>
        <span className="cte-nav-bottom"><CustomThemeIcon name="settings" /></span>
      </div>
      <div className="cte-conversations cte-glass">
        <div className="cte-list-header"><strong>Your workspace</strong><div className="cte-tools"><CustomThemeIcon name="search" /><CustomThemeIcon name="people" /><CustomThemeIcon name="bell" /></div></div>
        <div className="cte-search"><CustomThemeIcon name="search" /><span>Search conversations</span></div>
        <div className="cte-chat-list">{conversations.map((chat, index) => <div key={chat.name} className={`cte-row ${index === 0 ? "cte-row-selected" : ""}`}>
          <span className="cte-avatar">{chat.group ? <CustomThemeIcon name="people" /> : chat.initials}{!chat.group && <i className={chat.online ? "cte-online" : "cte-offline"} />}</span>
          <div><strong>{chat.name}</strong><p>{chat.text}</p></div><small>{index ? "9:30" : "Now"}</small>
        </div>)}</div>
      </div>
      <div className="cte-chat cte-glass">
        <div className="cte-chat-header cte-glass"><span className="cte-avatar">AM</span><div><strong>Alex Morgan</strong><p><i className="cte-online" /> Online</p></div><span className="cte-tools"><CustomThemeIcon name="search" /><CustomThemeIcon name="info" /></span></div>
        <div className="cte-messages"><span className="cte-day">Today</span>
          <div className="cte-message"><p>Hey! Ready for a fresh look?</p><time>10:24</time></div>
          <div className="cte-message cte-message-sent"><p>Yes! Making this space my own.</p><time>10:25 · Read</time></div>
          <div className="cte-message"><p>A little color goes a long way.</p><time>10:25</time></div>
        </div>
        <div className="cte-composer cte-glass"><span className="cte-action"><CustomThemeIcon name="plus" /></span><div className="cte-input"><span>Type a message…</span><CustomThemeIcon name="smile" /></div><span className="cte-action"><CustomThemeIcon name="send" /></span></div>
      </div>
    </div>
  </figure>;
}
