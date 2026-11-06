use std::str::FromStr;
use tauri::{
    webview::WebviewBuilder, AppHandle, LogicalPosition, LogicalSize, Manager, Url, WebviewUrl,
};

#[tauri::command]
async fn create_desktop_browser(
    app: AppHandle,
    id: String,
    url: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    let window = app
        .get_window("main")
        .ok_or_else(|| "Ventana principal 'main' no encontrada".to_string())?;

    // Si ya existe un webview con este id, mostrarlo y ajustar posición
    if let Some(existing_wv) = app.get_webview(&id) {
        let _ = existing_wv.show();
        let _ = existing_wv.set_position(LogicalPosition::new(x, y));
        let _ = existing_wv.set_size(LogicalSize::new(width.max(10.0), height.max(10.0)));
        if let Ok(parsed_url) = Url::from_str(&url) {
            let _ = existing_wv.navigate(parsed_url);
        }
        return Ok(());
    }

    let parsed_url = Url::from_str(&url).map_err(|e| format!("URL inválida: {e}"))?;
    let webview_url = WebviewUrl::External(parsed_url);
    let builder = WebviewBuilder::new(&id, webview_url);

    let pos = LogicalPosition::new(x, y);
    let size = LogicalSize::new(width.max(10.0), height.max(10.0));

    window
        .add_child(builder, pos, size)
        .map_err(|e| format!("Error al crear WebView hijo: {e}"))?;

    Ok(())
}

#[tauri::command]
async fn update_desktop_browser_bounds(
    app: AppHandle,
    id: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        let _ = wv.set_position(LogicalPosition::new(x, y));
        let _ = wv.set_size(LogicalSize::new(width.max(10.0), height.max(10.0)));
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn navigate_desktop_browser(
    app: AppHandle,
    id: String,
    url: String,
) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        let parsed_url = Url::from_str(&url).map_err(|e| format!("URL inválida: {e}"))?;
        wv.navigate(parsed_url)
            .map_err(|e| format!("Error navegando en WebView: {e}"))?;
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn desktop_browser_back(app: AppHandle, id: String) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        wv.eval("window.history.back()")
            .map_err(|e| format!("Error retrocediendo: {e}"))?;
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn desktop_browser_forward(app: AppHandle, id: String) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        wv.eval("window.history.forward()")
            .map_err(|e| format!("Error avanzando: {e}"))?;
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn desktop_browser_reload(app: AppHandle, id: String) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        wv.reload()
            .map_err(|e| format!("Error recargando: {e}"))?;
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn set_desktop_browser_visible(
    app: AppHandle,
    id: String,
    visible: bool,
) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        if visible {
            let _ = wv.show();
        } else {
            let _ = wv.hide();
        }
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn focus_desktop_browser(app: AppHandle, id: String) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        // En Windows, llamar a wv.set_focus() roba el foco Win32 a la ventana principal de Tauri,
        // abortando los eventos de click en los botones y barra de React.
        // wv.show() mantiene la visibilidad sin secuestrar el foco de entrada del anfitrión.
        let _ = wv.show();
        Ok(())
    } else {
        Err(format!("WebView '{id}' no encontrado"))
    }
}

#[tauri::command]
async fn close_desktop_browser(app: AppHandle, id: String) -> Result<(), String> {
    if let Some(wv) = app.get_webview(&id) {
        wv.close().map_err(|e| format!("Error cerrando WebView: {e}"))?;
        Ok(())
    } else {
        Ok(())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            create_desktop_browser,
            update_desktop_browser_bounds,
            navigate_desktop_browser,
            desktop_browser_back,
            desktop_browser_forward,
            desktop_browser_reload,
            set_desktop_browser_visible,
            focus_desktop_browser,
            close_desktop_browser,
        ])
        .run(tauri::generate_context!())
        .expect("error while running LINced");
}
