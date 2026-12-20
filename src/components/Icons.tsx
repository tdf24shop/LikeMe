import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  FlipHorizontal,
  Globe,
  GraduationCap,
  Heart,
  Home,
  Image as ImageIcon,
  Info,
  KeyRound,
  Languages,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Navigation,
  Pause,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquarePlus,
  ThumbsUp,
  Trash2,
  Upload,
  User as UserIcon,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  UserX,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';

export {
  ArrowLeft,
  Award,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  FlipHorizontal,
  Globe,
  GraduationCap,
  Heart,
  Home,
  ImageIcon,
  Info,
  KeyRound,
  Languages,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Navigation,
  Pause,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquarePlus,
  ThumbsUp,
  Trash2,
  Upload,
  UserIcon,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  UserX,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  X,
};

export function VerifiedCheck({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Verified"
      className="ls-verified-icon"
    >
      <circle cx="12" cy="12" r="10" fill="#1877F2" />
      <path
        d="M8 12.4L10.7 15.1L16.4 9.2"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Modern layered Groups & Pages icon: a community hub card in front
 * paired with a peeking page sheet behind for clear distinction from Friends.
 */
export function GroupsPagesIcon({
  size = 20,
  strokeWidth = 2,
  active = false,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  active?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Back layered Page sheet */}
      <path
        d="M7.8 6.8V5.2A2.6 2.6 0 0 1 10.4 2.6H19a2.6 2.6 0 0 1 2.6 2.6v8.6a2.6 2.6 0 0 1-2.6 2.6h-2.2"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.12 : 0}
      />
      {/* Page accent lines on top peeking corner */}
      <path d="M12.2 5.1h5.6" strokeWidth={Math.max(1.6, strokeWidth - 0.3)} />
      {/* Front rounded Group / Community card */}
      <rect
        x="2.4"
        y="7"
        width="14.4"
        height="14.4"
        rx="3.8"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
      />
      {/* Lead member silhouette inside the front community card */}
      <circle cx="9.6" cy="12.1" r="2.15" />
      <path d="M5.75 18.2c.55-1.95 2.02-3 3.85-3s3.3 1.05 3.85 3" />
      {/* Tiny page signal dot on peeking corner */}
      <circle cx="19.1" cy="9.4" r="0.95" fill="currentColor" stroke="none" />
    </svg>
  );
}

