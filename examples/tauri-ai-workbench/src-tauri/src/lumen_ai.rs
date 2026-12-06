//! Tauri v2 Rust command module matching Lumen's `tauri-ai-workbench` recipe contract.

use std::collections::HashMap;
use std::sync::{
    Arc, Mutex,
    atomic::{AtomicBool, Ordering},
};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::{State, ipc::Channel};

/// Shared cancellation flags keyed by frontend `request_id`.
#[derive(Default)]
pub struct CancellationRegistry {
    flags: Mutex<HashMap<String, Arc<AtomicBool>>>,
}

impl CancellationRegistry {
    pub(crate) fn register(&self, request_id: &str) -> Arc<AtomicBool> {
        let flag = Arc::new(AtomicBool::new(false));
        if let Ok(mut guard) = self.flags.lock() {
            guard.insert(request_id.to_owned(), Arc::clone(&flag));
        }
        flag
    }

    pub(crate) fn cancel(&self, request_id: &str) {
        if let Ok(guard) = self.flags.lock()
            && let Some(flag) = guard.get(request_id)
        {
            flag.store(true, Ordering::SeqCst);
        }
    }

    pub(crate) fn remove(&self, request_id: &str) {
        if let Ok(mut guard) = self.flags.lock() {
            guard.remove(request_id);
        }
    }
}

/// Incoming conversation turn sent from the frontend.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationTurn {
    #[allow(dead_code)]
    pub role: String,
    #[allow(dead_code)]
    pub content: String,
}

/// Stream frame serialized over `tauri::ipc::Channel` to `tauri-ai-transport.ts`.
#[derive(Clone, Debug, Serialize)]
#[serde(tag = "event", content = "data", rename_all = "camelCase")]
pub enum LumenAiStreamFrame {
    Reasoning {
        text: String,
    },
    Delta {
        text: String,
    },
    Source {
        id: String,
        label: String,
        href: String,
    },
    Tool {
        id: String,
        label: String,
        detail: String,
        status: String,
    },
    Approval {
        id: String,
        label: String,
        detail: String,
    },
    Done,
    #[allow(dead_code)]
    Error {
        message: String,
    },
}

/// Explicit approval outcome returned to `createTauriApprovalHandler`.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApprovalResponse {
    pub status: &'static str,
    pub message: String,
}

/// Read-only streaming command demonstrating paced `tauri::ipc::Channel` frames and cancellation.
#[tauri::command]
pub async fn lumen_stream_prompt(
    request_id: String,
    prompt: String,
    _history: Vec<ConversationTurn>,
    on_event: Channel<LumenAiStreamFrame>,
    registry: State<'_, CancellationRegistry>,
) -> Result<(), String> {
    let canceled = registry.register(&request_id);

    let frames = [
        LumenAiStreamFrame::Reasoning {
            text: "Inspecting local Rust context over Tauri v2 IPC… ".into(),
        },
        LumenAiStreamFrame::Reasoning {
            text: "Keeping this stream read-only until explicit user approval.".into(),
        },
        LumenAiStreamFrame::Tool {
            id: "local-index".into(),
            label: "Rust workspace scanner".into(),
            detail: "Reading local metadata in Rust memory.".into(),
            status: "running".into(),
        },
        LumenAiStreamFrame::Delta {
            text: "Live response from Tauri v2 Rust backend for ".into(),
        },
        LumenAiStreamFrame::Delta {
            text: format!("“{prompt}”. "),
        },
        LumenAiStreamFrame::Delta {
            text: "Swap this stub with Ollama, llama.cpp, or Candle while keeping the exact Lumen stream contract.".into(),
        },
        LumenAiStreamFrame::Tool {
            id: "local-index".into(),
            label: "Rust workspace scanner".into(),
            detail: "Completed with zero filesystem writes.".into(),
            status: "success".into(),
        },
        LumenAiStreamFrame::Source {
            id: "lumen-tauri".into(),
            label: "Lumen Tauri v2 Guide".into(),
            href: "https://lumen.santi020k.com/docs/frameworks/tauri".into(),
        },
        LumenAiStreamFrame::Approval {
            id: format!("approve-{request_id}"),
            label: "Approve local Rust action?".into(),
            detail: "Exercises lumen_resolve_approval in Rust without mutating files.".into(),
        },
        LumenAiStreamFrame::Done,
    ];

    for frame in frames {
        if canceled.load(Ordering::SeqCst) {
            break;
        }
        tokio::time::sleep(Duration::from_millis(85)).await;
        if canceled.load(Ordering::SeqCst) {
            break;
        }
        on_event.send(frame).map_err(|err| err.to_string())?;
    }

    registry.remove(&request_id);
    Ok(())
}

/// Cancels an active streaming request when the user clicks Stop.
#[tauri::command]
pub fn lumen_cancel_stream(request_id: String, registry: State<'_, CancellationRegistry>) {
    registry.cancel(&request_id);
}

/// Explicit side-effect command invoked only after the user approves or rejects an `ApprovalCard`.
#[tauri::command]
pub async fn lumen_resolve_approval(
    request_id: String,
    decision: String,
) -> Result<ApprovalResponse, String> {
    match decision.as_str() {
        "approve" => Ok(ApprovalResponse {
            status: "approved",
            message: format!("Rust backend confirmed approval for {request_id}."),
        }),
        "reject" => Ok(ApprovalResponse {
            status: "rejected",
            message: format!("Rust backend recorded rejection for {request_id}."),
        }),
        _ => Ok(ApprovalResponse {
            status: "uncertain",
            message: "Unrecognized approval decision.".into(),
        }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cancellation_registry_toggles_and_cleans_up() {
        let registry = CancellationRegistry::default();
        let flag = registry.register("req-1");
        assert!(!flag.load(Ordering::SeqCst));
        registry.cancel("req-1");
        assert!(flag.load(Ordering::SeqCst));
        registry.remove("req-1");
    }

    #[test]
    fn stream_frame_serialization_matches_typescript_parser() {
        let delta = serde_json::to_value(LumenAiStreamFrame::Delta {
            text: "hello".into(),
        })
        .expect("serialize delta");
        assert_eq!(delta["event"], "delta");
        assert_eq!(delta["data"]["text"], "hello");

        let done = serde_json::to_value(LumenAiStreamFrame::Done).expect("serialize done");
        assert_eq!(done["event"], "done");
    }
}
