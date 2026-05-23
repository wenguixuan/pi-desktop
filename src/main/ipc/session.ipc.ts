import { ipcMain } from 'electron'

/**
 * Register IPC handlers for session management operations.
 *
 * Architecture: Adapter pattern — IPC handlers delegate to session management
 * logic. Initially stubbed; real implementations will use pi SDK's SessionManager.
 */
export function registerSessionIpc(): void {
  ipcMain.handle('session:listSessions', async () => {
    // TODO: Implement with pi SDK SessionManager
    return []
  })

  ipcMain.handle('session:openSession', async (_event, _path: string) => {
    // TODO: Implement with pi SDK SessionManager
    return ''
  })

  ipcMain.handle('session:forkSession', async (_event, _entryId: string) => {
    // TODO: Implement with pi SDK SessionManager
    return ''
  })

  ipcMain.handle('session:deleteSession', async (_event, _path: string) => {
    // TODO: Implement with pi SDK SessionManager
  })

  ipcMain.handle('session:getSessionTree', async (_event, _sessionId: string) => {
    // TODO: Implement with pi SDK SessionManager
    return null
  })
}
