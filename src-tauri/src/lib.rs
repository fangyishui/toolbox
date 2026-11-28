use std::fs;
use std::path::PathBuf;
use tauri::Manager;

// 获取应用配置目录的辅助函数
fn get_config_dir(app_handle: &tauri::AppHandle) -> Result<PathBuf, String> {
    app_handle
        .path()
        .app_config_dir()
        .map_err(|e| e.to_string())
}

// 获取配置文件的路径
fn get_file_path(app_handle: &tauri::AppHandle, filename: &str) -> Result<PathBuf, String> {
    let mut dir = get_config_dir(app_handle)?;
    if !dir.exists() {
        fs::create_dir_all(&dir).map_err(|e| format!("无法创建配置目录: {}", e))?;
    }
    dir.push(filename);
    Ok(dir)
}

#[tauri::command]
fn load_config(app_handle: tauri::AppHandle) -> Result<String, String> {
    let path = get_file_path(&app_handle, "config.json")?;
    if !path.exists() {
        // 如果文件不存在，返回空字符串，让前端初始化默认值
        return Ok("".to_string());
    }
    fs::read_to_string(path).map_err(|e| format!("读取 config.json 失败: {}", e))
}

#[tauri::command]
fn save_config(app_handle: tauri::AppHandle, content: String) -> Result<(), String> {
    let path = get_file_path(&app_handle, "config.json")?;
    fs::write(path, content).map_err(|e| format!("保存 config.json 失败: {}", e))
}

#[tauri::command]
fn load_menus(app_handle: tauri::AppHandle) -> Result<String, String> {
    let path = get_file_path(&app_handle, "menu.json")?;
    if !path.exists() {
        // 返回空字符串，让前端初始化默认值
        return Ok("".to_string());
    }
    fs::read_to_string(path).map_err(|e| format!("读取 menu.json 失败: {}", e))
}

#[tauri::command]
fn save_menus(app_handle: tauri::AppHandle, content: String) -> Result<(), String> {
    let path = get_file_path(&app_handle, "menu.json")?;
    fs::write(path, content).map_err(|e| format!("保存 menu.json 失败: {}", e))
}

#[tauri::command]
fn open_config_dir(app_handle: tauri::AppHandle) -> Result<(), String> {
    let dir = get_config_dir(&app_handle)?;
    if !dir.exists() {
        fs::create_dir_all(&dir).map_err(|e| format!("无法创建配置目录: {}", e))?;
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(dir)
            .spawn()
            .map_err(|e| format!("无法打开资源管理器: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(dir)
            .spawn()
            .map_err(|e| format!("无法打开访达: {}", e))?;
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(dir)
            .spawn()
            .map_err(|e| format!("无法打开文件管理器: {}", e))?;
    }

    Ok(())
}

// 校验数据键名，防止路径穿越
fn validate_key(key: &str) -> Result<(), String> {
    if key.is_empty() || !key.chars().all(|c| c.is_alphanumeric() || c == '-' || c == '_') {
        return Err("非法的数据键名".to_string());
    }
    Ok(())
}

// 通用数据读取：按 key 读写 config 目录下的 <key>.json
#[tauri::command]
fn load_data(app_handle: tauri::AppHandle, key: String) -> Result<String, String> {
    validate_key(&key)?;
    let path = get_file_path(&app_handle, &format!("{}.json", key))?;
    if !path.exists() {
        return Ok("".to_string());
    }
    fs::read_to_string(path).map_err(|e| format!("读取 {}.json 失败: {}", key, e))
}

#[tauri::command]
fn save_data(app_handle: tauri::AppHandle, key: String, content: String) -> Result<(), String> {
    validate_key(&key)?;
    let path = get_file_path(&app_handle, &format!("{}.json", key))?;
    fs::write(path, content).map_err(|e| format!("保存 {}.json 失败: {}", key, e))
}

#[tauri::command]
fn get_app_info() -> serde_json::Value {
    let compile_time = option_env!("BUILD_TIME").unwrap_or("2026-06-08 15:00:00");
    let rust_version = option_env!("RUSTC_VERSION").unwrap_or("1.96.0");
    
    serde_json::json!({
        "name": "Developer Toolbox",
        "appNameEn": "Developer Toolbox",
        "appNameZh": "开发者工具箱",
        "version": "1.0.0",
        "buildTime": compile_time,
        "platform": std::env::consts::OS,
        "tauriVersion": "2.x",
        "rustVersion": rust_version,
        "vueVersion": "3.5.13",
        "author": "Rowan",
        "offlineOnly": true,
        "description": "完全离线的本地开发者实用工具箱，无网络依赖，保护数据安全。"
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            load_config,
            save_config,
            load_menus,
            save_menus,
            open_config_dir,
            load_data,
            save_data,
            get_app_info
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
