import { useState } from 'react';
import type { User } from '../types/litesms';
import { getInitials } from '../utils/store';

interface AvatarProps {
  user: Pick<User, 'fullName' | 'avatarUrl' | 'avatarColor'>;
  size?: number;
}

export function Avatar({ user, size = 40 }: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(user.avatarUrl && !imgError);
  const fontSize = Math.max(12, Math.round(size * 0.36));

  return (
    <span
      className="ls-avatar"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: user.avatarColor || '#1877F2',
        fontSize: `${fontSize}px`,
      }}
    >
      {showImage ? (
        <img
          src={user.avatarUrl}
          alt={user.fullName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        getInitials(user.fullName)
      )}
    </span>
  );
}
