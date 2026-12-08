/* No navegador não há notificações agendadas: as funções existem para o app rodar igual. */
export async function setupNotifications() {}
export async function hasPermission() { return false; }
export async function askPermission() { return false; }
export async function syncReminders(_times: number[], _name: string) {}
export async function scheduleRestDone(_seconds: number): Promise<string | undefined> { return undefined; }
export async function cancelNotification(_id?: string) {}
export async function testReminder(_name: string) { return false; }
