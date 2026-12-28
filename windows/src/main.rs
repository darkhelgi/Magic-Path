// В готовой программе не открывать рядом чёрное окно консоли.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;
use tauri::{ipc::Channel, webview::{Color, NewWindowResponse}, Manager, State, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::{Update, UpdaterExt};

/// Страница самой игры. Всё остальное (почта, Telegram, статьи) открывает Windows, а не окно игры.
fn is_game(url: &Url) -> bool {
    match url.scheme() {
        "tauri" | "about" | "blob" | "data" => true,
        "http" | "https" => url.host_str() == Some("tauri.localhost"),
        _ => false,
    }
}

fn open_outside<R: tauri::Runtime>(app: &tauri::AppHandle<R>, url: &Url) {
    if matches!(url.scheme(), "http" | "https" | "mailto") {
        if let Err(e) = app.opener().open_url(url.as_str(), None::<&str>) {
            eprintln!("open {url}: {e}");
        }
    }
}

/// Программу из Microsoft Store обновляет сам магазин.
fn from_store() -> bool {
    std::env::current_exe().is_ok_and(|p| p.components().any(|c| c.as_os_str() == "WindowsApps"))
}

/// Скачанное обновление ждёт здесь, пока ребёнок не вернётся на заглавную страницу.
struct Ready(Mutex<Option<(Update, Vec<u8>)>>);

/// Номер новой версии, если она вышла.
#[tauri::command]
async fn update_check(app: tauri::AppHandle) -> Result<Option<String>, String> {
    if from_store() {
        return Ok(None);
    }
    let found = app.updater().map_err(|e| e.to_string())?.check().await;
    Ok(found.map_err(|e| e.to_string())?.map(|u| u.version))
}

/// Где лежит лёгкое обновление: рядом с latest.json, под именем light.json.
fn light_url(app: &tauri::AppHandle) -> Option<Url> {
    let full = app.config().plugins.0.get("updater")?.get("endpoints")?.get(0)?.as_str()?;
    Url::parse(&full.replace("latest.json", "light.json")).ok()
}

/// Скачать новую версию и проверить её подпись. В канал идут проценты.
/// light: установщик без картинок, песен и голоса; игра просит его, когда уже собрала их у себя (Pack.stock).
#[tauri::command]
async fn update_download(app: tauri::AppHandle, ready: State<'_, Ready>, progress: Channel<u64>, light: Option<bool>) -> Result<(), String> {
    let mut builder = app.updater_builder();
    if light == Some(true) {
        let url = light_url(&app).ok_or("нет адреса лёгкого обновления")?;
        builder = builder.endpoints(vec![url]).map_err(|e| e.to_string())?;
    }
    let found = builder.build().map_err(|e| e.to_string())?.check().await;
    let update = found.map_err(|e| e.to_string())?.ok_or("нет новой версии")?;
    let (mut got, mut said) = (0u64, 0u64);
    let bytes = update
        .download(
            |n, total| {
                got += n as u64;
                let pc = total.filter(|t| *t > 0).map_or(0, |t| got * 100 / t);
                if pc > said {
                    said = pc;
                    let _ = progress.send(pc);
                }
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())?;
    *ready.0.lock().unwrap() = Some((update, bytes));
    Ok(())
}

/// Поставить скачанное. Установщик сам закроет и снова откроет игру.
#[tauri::command]
async fn update_install(ready: State<'_, Ready>) -> Result<(), String> {
    let (update, bytes) = ready.0.lock().unwrap().take().ok_or("обновление не скачано")?;
    update.install(bytes).map_err(|e| e.to_string())
}

#[tauri::command]
fn full_screen(window: WebviewWindow, on: bool) -> Result<(), String> {
    window.set_fullscreen(on).map_err(|e| e.to_string())
}

/// Кнопка «Выйти» в игре. Окно закрывается обычным образом, чтобы браузерная часть успела дописать сохранение.
#[tauri::command]
fn quit(window: WebviewWindow) -> Result<(), String> {
    window.close().map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        // Второй запуск не открывает вторую игру (у них общие игроки), а показывает уже открытую.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        // Ссылки ловим сами (ниже), поэтому перехват кликов внутри страницы выключен.
        .plugin(tauri_plugin_opener::Builder::new().open_js_links_on_click(false).build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Ready(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![update_check, update_download, update_install, full_screen, quit])
        .setup(|app| {
            let (nav, popup) = (app.handle().clone(), app.handle().clone());
            WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Заколдованная тропинка")
                .inner_size(1280.0, 800.0)
                .min_inner_size(800.0, 560.0)
                .center()
                .maximized(true)
                .fullscreen(true)
                .background_color(Color(20, 38, 30, 255))
                .on_document_title_changed(|w, title| {
                    let _ = w.set_title(&title);
                })
                .on_navigation(move |url| {
                    let ok = is_game(url);
                    if !ok {
                        open_outside(&nav, url);
                    }
                    ok
                })
                .on_new_window(move |url, _| {
                    open_outside(&popup, &url);
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("не удалось запустить игру");
}
