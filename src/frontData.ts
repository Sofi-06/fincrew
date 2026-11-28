// Datos simulados copiados del front (Sofi-06/BancaAgentica-front, src/data). Solo lectura de ese repo.
export const agents: any[] = [
  { name: 'Savings Agent', description: 'Ahorrando para tus metas', status: 'Activo', tone: 'sage', icon: 'savings' },
  { name: 'Payment Agent', description: 'Gestionando tus pagos', status: 'Pendiente', tone: 'peach', icon: 'payment' },
  { name: 'Audit Agent', description: 'Monitoreando movimientos', status: 'Activo', tone: 'green', icon: 'audit' },
  { name: 'Budget Agent', description: 'Organizando tu presupuesto', status: 'Activo', tone: 'blue', icon: 'budget' },
]

export const activities: any[] = [
  { title: 'Ahorro automático', detail: '$300.000 COP', time: 'Hace 10 min', tone: 'sage', icon: 'up' },
  { title: 'Pago de suscripción', detail: 'Netflix', time: 'Hace 1 h', tone: 'gray', icon: 'payment' },
  { title: 'Ingreso recibido', detail: '$1.500.000 COP', time: 'Ayer', tone: 'peach', icon: 'down' },
]
export const agentProfiles: any[] = [
  {
    id: 'savings', name: 'Savings Agent', icon: 'savings', tone: 'sage', status: 'Activo',
    description: 'Ahorra automáticamente según tus reglas.',
    metaLabel: 'Meta de ahorro', metaValue: '$400.000', metaTotal: '/ $1.000.000', progress: 40,
    tags: ['Ahorro', 'Metas', 'Rendimiento'],
    detail: 'Tu agente de ahorro se encarga de separar una parte de tus ingresos, invertirla y avisarte cuando sea el mejor momento para moverla.',
  },
  {
    id: 'payment', name: 'Payment Agent', icon: 'payment', tone: 'peach', status: 'Pendiente',
    description: 'Gestiona tus pagos recurrentes y servicios.',
    metaLabel: 'Próximo pago', metaValue: 'Netflix · 29 Nov', tags: ['Pagos', 'Servicios', 'Control'],
    detail: 'Tu agente de pagos sigue tus servicios y te avisa antes de cada cobro para que decidas con tranquilidad.',
  },
  {
    id: 'budget', name: 'Budget Agent', icon: 'budget', tone: 'blue', status: 'Activo',
    description: 'Organiza tu presupuesto y controla tus gastos.',
    metaLabel: 'Gasto de este mes', metaValue: '$1.250.000', metaTotal: '/ $2.000.000', progress: 62.5,
    tags: ['Presupuesto', 'Gastos', 'Metas'],
    detail: 'Tu agente de presupuesto organiza tus categorías, sigue tus gastos y te ayuda a mantenerte dentro de tus límites.',
  },
  {
    id: 'audit', name: 'Audit Agent', icon: 'audit', tone: 'green', status: 'Activo',
    description: 'Monitorea y te avisa sobre movimientos inusuales.',
    metaLabel: 'Última revisión', metaValue: 'Hace 1 h', tags: ['Auditoría', 'Alertas', 'Seguridad'],
    detail: 'Tu agente de auditoría revisa tus movimientos y te avisa cuando detecta algo fuera de lo habitual.',
  },
]

export const budgetCategories: any[] = [
  { name: 'Comida', icon: 'food', tone: 'sage', spent: 450000, limit: 600000, color: 'green' },
  { name: 'Transporte', icon: 'transport', tone: 'peach', spent: 180000, limit: 300000, color: 'orange' },
  { name: 'Suscripciones', icon: 'payment', tone: 'blue', spent: 120000, limit: 200000, color: 'blue' },
  { name: 'Entretenimiento', icon: 'entertainment', tone: 'sage', spent: 90000, limit: 250000, color: 'green' },
  { name: 'Ahorro', icon: 'savings', tone: 'sage', spent: 300000, limit: 500000, color: 'green' },
  { name: 'Servicios', icon: 'home', tone: 'peach', spent: 250000, limit: 400000, color: 'orange' },
]

export const approvalExamples: any[] = [
  { id: 'transfer', title: 'Transferencia a ahorro', amount: '$300.000 COP', agent: 'Savings Agent', agentIcon: 'savings', icon: 'payment', tone: 'peach', reason: 'Ahorro automático', rule: 'Ahorro del 20% de tu ingreso mensual.', time: 'Hace 10 min', limit: '$1.000.000 COP', account: 'Cuenta de ahorro Belo', description: 'El agente propone transferir el 20% de tu ingreso mensual a tu cuenta de ahorro para ayudarte a cumplir tus metas financieras.' },
  { id: 'shopping', title: 'Compra en línea', amount: '$350.000 COP', agent: 'Payment Agent', agentIcon: 'payment', icon: 'shopping', tone: 'peach', reason: 'Compra fuera de tu patrón usual', rule: 'Monto superior a tu gasto promedio en compras en línea.', time: 'Hace 1 h', limit: '$500.000 COP', account: 'Cuenta principal', description: 'El agente detectó una compra en línea fuera de tu patrón habitual y solicita tu aprobación antes de continuar.' },
  { id: 'subscription', title: 'Pago de suscripción', amount: '$29.900 COP', agent: 'Payment Agent', agentIcon: 'payment', icon: 'subscription', tone: 'blue', reason: 'Nuevo servicio detectado', rule: 'Nueva suscripción requiere aprobación.', time: 'Hace 3 h', limit: '$200.000 COP', account: 'Cuenta principal', description: 'El agente encontró una nueva suscripción y quiere que la revises antes de programar el pago.' },
]

export const activityEntries: any[] = [
  { id: 1, agent: 'Savings Agent', icon: 'savings', tone: 'sage', title: 'Transferencia a ahorro', description: 'Movió dinero a tu cuenta de ahorro según tus reglas.', amount: '$300.000 COP', time: 'Hoy, 10:24', status: 'Completado', category: 'Ahorro' },
  { id: 2, agent: 'Payment Agent', icon: 'payment', tone: 'peach', title: 'Pago de suscripción', description: 'Pagó Netflix desde tu cuenta Belo.', amount: '$29.900 COP', time: 'Hoy, 08:17', status: 'Pendiente', category: 'Pagos' },
  { id: 3, agent: 'Audit Agent', icon: 'audit', tone: 'green', title: 'Revisión de gasto', description: 'Detectó un gasto inusual y lo revisó automáticamente.', amount: '$450.000 COP', time: 'Ayer, 17:43', status: 'Aprobado', category: 'Auditoría' },
  { id: 4, agent: 'Budget Agent', icon: 'budget', tone: 'blue', title: 'Ajuste de presupuesto', description: 'Reasignó fondos en la categoría Entretenimiento.', amount: '$200.000 COP', time: 'Ayer, 12:06', status: 'Completado', category: 'Auditoría' },
  { id: 5, agent: 'Savings Agent', icon: 'savings', tone: 'sage', title: 'Interés generado', description: 'Tu ahorro generó rendimientos este mes.', amount: '$12.450 COP', time: 'Ayer, 09:21', status: 'Completado', category: 'Ahorro' },
  { id: 6, agent: 'Payment Agent', icon: 'payment', tone: 'peach', title: 'Pago de servicios', description: 'Programó el pago de energía para el próximo mes.', amount: '$180.000 COP', time: '25 Nov, 16:30', status: 'Pendiente', category: 'Pagos' },
]

