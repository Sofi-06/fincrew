// Datos simulados copiados del front (Sofi-06/BancaAgentica-front, src/data). Solo lectura de ese repo.
export const agents: any[] = [
  { name: 'Savings Agent', description: 'Ahorrando para tus metas', status: 'Activo', tone: 'sage', icon: 'savings' },
  { name: 'Payment Agent', description: 'Gestionando tus pagos', status: 'Pendiente', tone: 'peach', icon: 'payment' },
  { name: 'Audit Agent', description: 'Todavía no revisa movimientos', status: 'Pendiente', tone: 'green', icon: 'audit' },
  { name: 'Budget Agent', description: 'Todavía no organiza el presupuesto', status: 'Pendiente', tone: 'blue', icon: 'budget' },
]

export const activities: any[] = [
  { title: 'Propuesta de ahorro', detail: '$50.000 COP a Viaje', time: 'Hace 10 min', tone: 'sage', icon: 'up' },
  { title: 'Suscripción ya hecha', detail: 'Netflix $38.900', time: 'Hace 1 h', tone: 'gray', icon: 'payment' },
  { title: 'Saldo disponible', detail: '$1.250.000 COP', time: 'Hoy', tone: 'peach', icon: 'down' },
]
export const agentProfiles: any[] = [
  {
    id: 'savings', name: 'Savings Agent', icon: 'savings', tone: 'sage', status: 'Activo',
    description: 'Propone apartar plata cuando una categoría pasa el aviso. Tú apruebas.',
    metaLabel: 'Alcancía Viaje', metaValue: '$200.000', metaTotal: '', progress: null,
    tags: ['Ahorro', 'Aprobación'],
    detail: 'Si comida llega al 80% de $300.000, propone pasar hasta $50.000 a la alcancía Viaje. No mueve la plata solo.',
  },
  {
    id: 'payment', name: 'Payment Agent', icon: 'payment', tone: 'peach', status: 'Pendiente',
    description: 'Ve suscripciones ya hechas y no programa cobros.',
    metaLabel: 'Estado', metaValue: 'Sin ejecutar', tags: ['Pagos'],
    detail: 'Netflix ya aparece como un gasto hecho. Este agente no crea un pago ni mueve plata.',
  },
  {
    id: 'budget', name: 'Budget Agent', icon: 'budget', tone: 'blue', status: 'Pendiente',
    description: 'Todavía no organiza el presupuesto por su cuenta.',
    metaLabel: 'Estado', metaValue: 'Sin ejecutar', metaTotal: '', progress: null,
    tags: ['Presupuesto', 'Gastos', 'Metas'],
    detail: 'Las reglas de comida y transporte las aplica el agente de ahorro. Este agente todavía no corre.',
  },
  {
    id: 'audit', name: 'Audit Agent', icon: 'audit', tone: 'green', status: 'Pendiente',
    description: 'Todavía no revisa movimientos por su cuenta.',
    metaLabel: 'Estado', metaValue: 'Sin ejecutar', tags: ['Auditoría', 'Alertas', 'Seguridad'],
    detail: 'Todavía no marca movimientos raros. No hay una revisión automática.',
  },
]

export const budgetCategories: any[] = [
  { name: 'Comida', icon: 'food', tone: 'sage', spent: 280000, limit: 300000, color: 'green' },
  { name: 'Transporte', icon: 'transport', tone: 'peach', spent: 98000, limit: 150000, color: 'orange' },
  { name: 'Suscripciones', icon: 'payment', tone: 'blue', spent: 38900, limit: 200000, color: 'blue' },
  { name: 'Entretenimiento', icon: 'entertainment', tone: 'sage', spent: 0, limit: 250000, color: 'green' },
  { name: 'Ahorro', icon: 'savings', tone: 'sage', spent: 0, limit: 100000, color: 'green' },
  { name: 'Servicios', icon: 'home', tone: 'peach', spent: 0, limit: 400000, color: 'orange' },
]

export const approvalExamples: any[] = [
  { id: 'transfer', title: 'Transferencia a ahorro', amount: '$50.000 COP', agent: 'Savings Agent', agentIcon: 'savings', icon: 'payment', tone: 'peach', reason: 'Comida va en 93% del tope', rule: 'Aviso al 80% de $300.000. Propuesta máxima $50.000 hacia la alcancía Viaje.', time: 'Hace 10 min', limit: '$50.000 COP', account: 'Alcancía Viaje', description: 'El agente propone pasar $50.000 a la alcancía Viaje porque comida ya va en $280.000 de $300.000. No se mueve hasta que tú apruebes.' },
  { id: 'shopping', title: 'Compra en línea', amount: '$350.000 COP', agent: 'Payment Agent', agentIcon: 'payment', icon: 'shopping', tone: 'peach', reason: 'Compra fuera de tu patrón usual', rule: 'Monto superior a tu gasto promedio en compras en línea.', time: 'Hace 1 h', limit: '$500.000 COP', account: 'Cuenta principal', description: 'El agente detectó una compra en línea fuera de tu patrón habitual y solicita tu aprobación antes de continuar.' },
  { id: 'subscription', title: 'Pago de suscripción', amount: '$29.900 COP', agent: 'Payment Agent', agentIcon: 'payment', icon: 'subscription', tone: 'blue', reason: 'Nuevo servicio detectado', rule: 'Nueva suscripción requiere aprobación.', time: 'Hace 3 h', limit: '$200.000 COP', account: 'Cuenta principal', description: 'El agente encontró una nueva suscripción y quiere que la revises antes de programar el pago.' },
]

export const activityEntries: any[] = [
  { id: 1, agent: 'Savings Agent', icon: 'savings', tone: 'sage', title: 'Transferencia a ahorro', description: 'Propuso pasar $50.000 a la alcancía Viaje. Esperando tu aprobación.', amount: '$50.000 COP', time: 'Hoy, 10:24', status: 'Pendiente', category: 'Ahorro' },
  { id: 2, agent: 'Payment Agent', icon: 'payment', tone: 'peach', title: 'Pago de suscripción', description: 'Netflix ya está en los gastos ($38.900). Este agente no lo volvió a pagar.', amount: '$38.900 COP', time: 'Hoy, 08:17', status: 'Pendiente', category: 'Pagos' },
  { id: 3, agent: 'Audit Agent', icon: 'audit', tone: 'green', title: 'Revisión de gasto', description: 'Este agente todavía no revisa movimientos. No hay una alerta automática.', amount: '—', time: 'Sin revisión', status: 'Pendiente', category: 'Auditoría' },
  { id: 4, agent: 'Budget Agent', icon: 'budget', tone: 'blue', title: 'Presupuesto', description: 'Las reglas las aplica el agente de ahorro. Este agente no reasigna fondos.', amount: '—', time: 'Sin ejecución', status: 'Pendiente', category: 'Auditoría' },
  { id: 5, agent: 'Savings Agent', icon: 'savings', tone: 'sage', title: 'Alcancía Viaje', description: 'Saldo de la alcancía en la demo. El agente no le suma plata solo.', amount: '$200.000 COP', time: 'Hoy', status: 'Pendiente', category: 'Ahorro' },
  { id: 6, agent: 'Payment Agent', icon: 'payment', tone: 'peach', title: 'Pago de servicios', description: 'No hay un cobro futuro en los movimientos. No se programó ningún pago.', amount: '—', time: 'Sin programación', status: 'Pendiente', category: 'Pagos' },
]

