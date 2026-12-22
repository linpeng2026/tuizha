// 推闸吧 · 电工接线模拟器 — Tauri v2 桌面壳（Rust）
// 说明：电路仿真、绘图、界面全部在前端 index.html 里；Rust 只负责原生窗口、
// 以及导出 / 导入存档时调用系统原生的「另存为 / 打开」文件对话框。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;

/// 原生「另存为」：把前端传来的文本（JSON 存档）写到用户选的位置。
/// 返回 Some(路径) 表示已保存；None 表示用户取消。
#[tauri::command]
async fn save_text_file(default_name: String, contents: String) -> Result<Option<String>, String> {
    let name = if default_name.trim().is_empty() {
        "推闸吧-电路.json".to_string()
    } else {
        default_name
    };
    let picked = tauri::async_runtime::spawn_blocking(move || {
        rfd::FileDialog::new()
            .set_title("导出电路存档")
            .set_file_name(&name)
            .add_filter("推闸吧电路存档 (*.json)", &["json"])
            .save_file()
    })
    .await
    .map_err(|e| format!("文件对话框异常：{e}"))?;

    match picked {
        Some(path) => {
            fs::write(&path, contents.as_bytes()).map_err(|e| format!("写入失败：{e}"))?;
            Ok(Some(path.to_string_lossy().to_string()))
        }
        None => Ok(None),
    }
}

/// 原生「打开」：选择 JSON 存档，Rust 端先校验是合法 JSON，再把文本交回前端。
/// 返回 { name, data }；None 表示用户取消。
#[tauri::command]
async fn open_text_file() -> Result<Option<serde_json::Value>, String> {
    let picked = tauri::async_runtime::spawn_blocking(move || {
        rfd::FileDialog::new()
            .set_title("导入电路存档")
            .add_filter("推闸吧电路存档 (*.json)", &["json"])
            .pick_file()
    })
    .await
    .map_err(|e| format!("文件对话框异常：{e}"))?;

    match picked {
        Some(path) => {
            let data = fs::read_to_string(&path).map_err(|e| format!("读取失败：{e}"))?;
            serde_json::from_str::<serde_json::Value>(&data)
                .map_err(|e| format!("不是有效的 JSON 文件：{e}"))?;
            let name = path
                .file_name()
                .map(|s| s.to_string_lossy().to_string())
                .unwrap_or_else(|| "存档.json".to_string());
            Ok(Some(serde_json::json!({ "name": name, "data": data })))
        }
        None => Ok(None),
    }
}

/// 应用基础信息（用于调试 / 状态展示）
#[tauri::command]
fn app_info() -> serde_json::Value {
    serde_json::json!({
        "name": "推闸吧",
        "version": env!("CARGO_PKG_VERSION"),
        "shell": "tauri"
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_text_file,
            open_text_file,
            app_info
        ])
        .run(tauri::generate_context!())
        .expect("启动 推闸吧 失败");
}
