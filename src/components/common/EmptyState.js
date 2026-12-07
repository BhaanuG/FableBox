import React from 'react';
import { Film, SearchX } from 'lucide-react';
export default function EmptyState({ title = 'Nothing here just yet', text = 'Come back soon for more stories.', search = false, actionLabel, onAction }) { const Icon = search ? SearchX : Film; return <div className="empty-state"><Icon size={30} strokeWidth={1.4}/><h3>{title}</h3><p>{text}</p>{actionLabel&&onAction&&<button className="button button-outline empty-action" onClick={onAction}>{actionLabel}</button>}</div>; }
