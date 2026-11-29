import { cn } from "@/lib/utils";

interface UserAvatarProps {
  username: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

function getUsernameColor(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 65%, 45%)`;
}

const sizeClasses = {
  xs: "w-6 h-6 text-xs",
  sm: "w-8 h-8 text-sm",
  md: "w-10 h-10 text-base",
  lg: "w-14 h-14 text-xl",
};

export function UserAvatar({ username, size = "md", className }: UserAvatarProps) {
  const initials = username
    .slice(0, 2)
    .toUpperCase();
  const color = getUsernameColor(username);

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold text-white flex-shrink-0 select-none",
        sizeClasses[size],
        className
      )}
      style={{ backgroundColor: color }}
      title={username}
    >
      {initials}
    </div>
  );
}
