import { ipcMain, dialog } from 'electron'
import fs from 'fs/promises'

/**
 * Register IPC handlers for file system operations.
 *
 * These provide sandboxed file access for drag-and-drop attachments,
 * workspace browsing, etc. Full file operations (read, write, bash, edit)
 * are handled inside pi SDK agent sessions.
 */
export function registerFileIpc(): void {
  ipcMain.handle('file:readFile', async (_event, filePath: string) => {
    const content = await fs.readFile(filePath, 'utf-8')
    return content
  })

  ipcMain.handle('file:readFileBase64', async (_event, filePath: string) => {
    const content = await fs.readFile(filePath)
    return content.toString('base64')
  })

  ipcMain.handle('file:exists', async (_event, filePath: string) => {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('file:listDirectory', async (_event, dirPath: string) => {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })
    return entries.map((entry) => ({
      name: entry.name,
      isDirectory: entry.isDirectory(),
      isFile: entry.isFile(),
    }))
  })

  /**
   * Open a native file picker dialog and return the selected file path,
   * or null if cancelled.
   */
  ipcMain.handle('file:selectFile', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
    })
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    return result.filePaths[0]
  })
}
