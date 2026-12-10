import { useEffect, useState } from 'react'

interface UserAvatarProps {
  hasImage: boolean
  imageUrl?: string | null
  name: string
}

export function UserAvatar({ hasImage, imageUrl, name }: UserAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const initial = name.trim().charAt(0).toUpperCase() || 'L'

  useEffect(() => setImageFailed(false), [hasImage, imageUrl])

  if (hasImage && imageUrl && !imageFailed) {
    return <img src={imageUrl} alt="" onError={() => setImageFailed(true)} className="h-full w-full object-cover" />
  }

  return <span aria-hidden="true" className="flex h-full w-full items-center justify-center">{initial}</span>
}