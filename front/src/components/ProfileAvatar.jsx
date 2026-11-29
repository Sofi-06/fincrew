const fallback = '/images/sofia-avatar.png'

export default function ProfileAvatar({ avatarUrl, className = '' }) {
  return <img className={className} src={avatarUrl || fallback} alt="" onError={(event) => {
    if (event.currentTarget.src !== new URL(fallback, window.location.href).href) event.currentTarget.src = fallback
  }} />
}
