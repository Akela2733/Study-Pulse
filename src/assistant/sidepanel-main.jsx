import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AssistantApp from './AssistantApp.jsx';
import './assistant.css';
import { getLocal, setLocal } from '../shared/storage.js';

function SidePanelWrapper() {
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    getLocal(['eg_pending_assistant_action']).then((res) => {
      if (res.eg_pending_assistant_action) {
        setPendingAction(res.eg_pending_assistant_action);
      }
    });
    const onChanged = (changes, area) => {
      if (area === 'local' && changes.eg_pending_assistant_action?.newValue) {
        setPendingAction(changes.eg_pending_assistant_action.newValue);
      }
    };
    chrome?.storage?.onChanged?.addListener(onChanged);
    return () => chrome?.storage?.onChanged?.removeListener(onChanged);
  }, []);

  return (
    <div className="eg-sidepanel-root">
      <AssistantApp
        embedded={false}
        pendingAction={pendingAction}
        onClearPendingAction={() => {
          setPendingAction(null);
          setLocal({ eg_pending_assistant_action: null });
        }}
      />
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SidePanelWrapper />
  </React.StrictMode>
);
