//! Reference Tauri v2 Rust command module for Lumen's `tauri-ai-workbench` recipe.
//!
//! Copy this file into `src-tauri/src/lumen_ai.rs`, declare `mod lumen_ai;`, manage
//! `lumen_ai::CancellationRegistry::default()`, and register `lumen_stream_prompt`,
//! `lumen_cancel_stream`, and `lumen_resolve_approval` in `tauri::generate_handler![...]`.

use std::collections::HashMap;
use std::sync::{
    Arc, Mutex,
    atomic::{AtomicBool, Ordering},
};

use serde::{Deserialize, Serialize};
use tauri::{State, ipc::Channel};

/// Shared cancellation flags keyed by frontend `request_id`.
#[derive(Default)]
pub struct CancellationRegistry {
    flags: Mutex<HashMap<String, Arc<AtomicBool>>>,
}

impl CancellationRegistry {
    fn register(&self, request_id: &str) -> Arc<AtomicBool> {
        let flag = Arc::new(AtomicBool::new(false));
        if let Ok(mut guard) = self.flags.lock() {
            guard.insert(request_id.to_owned(), Arc::clone(&flag));
        }
        flag
    }

    fn cancel(&self, request_id: &str) {
        if let Ok(guard) = self.flags.lock()
            && let Some(flag) = guard.get(request_id)
        {
            flag.store(true, Ordering::SeqCst);
        }
    }

    fn remove(&self, request_id: &str) {
        if let Ok(mut guard) = self.flags.lock() {
            guard.remove(request_id);
        }
    }
}

/// Incoming history turn passed from the Lumen React workbench.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationTurn {
    pub role: String,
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

/// Read-only streaming command. Replace the stub stream with your local LLM (e.g. Ollama,
/// llama.cpp, Candle) or authenticated provider client while keeping side effects gated behind
/// `lumen_resolve_approval`.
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
            text: "Checking local model context in Rust...".into(),
        },
        LumenAiStreamFrame::Delta {
            text: format!("Received prompt in Tauri v2 Rust backend: {prompt}"),
        },
        LumenAiStreamFrame::Done,
    ];

    for frame in frames {
        if canceled.load(Ordering::SeqCst) {
            break;
        }
        on_event.send(frame).map_err(|err| err.to_string())?;
    }

    registry.remove(&request_id);
    Ok(())
}

/// Cancels an active streaming request when the user clicks Stop or unmounts the workbench.
#[tauri::command]
pub fn lumen_cancel_stream(
    request_id: String,
    registry: State<'_, CancellationRegistry>,
) {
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
            message: format!("Approved request {request_id} in Rust backend."),
        }),
        "reject" => Ok(ApprovalResponse {
            status: "rejected",
            message: format!("Rejected request {request_id}."),
        }),
        _ => Ok(ApprovalResponse {
            status: "uncertain",
            message: "Unrecognized approval decision.".into(),
        }),
    }
}
