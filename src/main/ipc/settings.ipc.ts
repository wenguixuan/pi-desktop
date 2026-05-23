import { ipcMain, dialog } from 'electron'
import { SettingsService } from '../services/settings'

/**
 * Register IPC handlers for settings operations.
 *
 * Architecture: Adapter pattern — IPC handlers bridge Electron's dialog API
 * and the SettingsService to the renderer process.
 *
 * @param settingsPath Optional custom path for the settings file.
 *                     Defaults to ~/.pi/pi-desktop/settings.json.
 */
export function registerSettingsIpc(settingsPath?: string): void {
  const settingsService = new SettingsService(settingsPath)

  ipcMain.handle('settings:getSettings', async () => {
    return settingsService.getSettings()
  })

  ipcMain.handle('settings:updateSetting', async (_event, key: string, value: unknown) => {
    return settingsService.updateSetting(key, value)
  })

  ipcMain.handle('settings:getApiKeys', async () => {
    return settingsService.getApiKeys()
  })

  ipcMain.handle('settings:setApiKey', async (_event, provider: string, key: string) => {
    return settingsService.setApiKey(provider, key)
  })

  ipcMain.handle('settings:selectDirectory', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    })
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    return result.filePaths[0]
  })
}
