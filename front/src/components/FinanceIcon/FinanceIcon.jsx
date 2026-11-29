import { ArrowUp, BarChart3, Bell, Bot, CarFront, Check, CreditCard, Gamepad2, House, Lightbulb, PiggyBank, Play, ShieldCheck, ShoppingCart, Sparkles, Target, UtensilsCrossed } from 'lucide-react'
import './FinanceIcon.css'

const icons = {
  savings: PiggyBank,
  payment: CreditCard,
  audit: ShieldCheck,
  budget: BarChart3,
  food: UtensilsCrossed,
  transport: CarFront,
  entertainment: Gamepad2,
  home: House,
  bell: Bell,
  shopping: ShoppingCart,
  subscription: Play,
  target: Target,
  up: ArrowUp,
  done: Check,
  idea: Lightbulb,
  bot: Bot,
  sparkle: Sparkles,
}

export default function FinanceIcon({ name, tone = 'sage', size = 'md', className = '' }) {
  const Icon = icons[name] || Sparkles
  return <span className={`finance-icon finance-icon--${tone} finance-icon--${size} ${className}`} aria-hidden="true"><Icon strokeWidth={2.3} fill={name === 'savings' ? 'currentColor' : 'none'} /></span>
}
