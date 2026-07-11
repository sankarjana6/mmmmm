import React from "react";
import {
  Film,
  Ticket,
  Shield,
  Sparkles,
  Star,
  Crown,
  Clapperboard,
  Tv,
  Activity,
  Compass,
  Flame,
  Gamepad2,
  Play,
  Smile,
  LucideProps
} from "lucide-react";

export const getIconComponent = (iconName: string): React.ComponentType<LucideProps> => {
  switch (iconName?.toLowerCase()) {
    case "ticket":
      return Ticket;
    case "shield":
      return Shield;
    case "sparkles":
      return Sparkles;
    case "star":
      return Star;
    case "crown":
      return Crown;
    case "clapperboard":
      return Clapperboard;
    case "tv":
      return Tv;
    case "activity":
      return Activity;
    case "compass":
      return Compass;
    case "flame":
      return Flame;
    case "gamepad":
      return Gamepad2;
    case "play":
      return Play;
    case "smile":
      return Smile;
    case "film":
    default:
      return Film;
  }
};

export const AVAILABLE_BRAND_ICONS = [
  { value: "film", label: "Film / Movie Reel" },
  { value: "ticket", label: "Ticket stub" },
  { value: "shield", label: "Military Shield" },
  { value: "sparkles", label: "Sparkles / VIP" },
  { value: "star", label: "Star rating" },
  { value: "crown", label: "Crown / Elite" },
  { value: "clapperboard", label: "Clapperboard" },
  { value: "tv", label: "TV / Screen" },
  { value: "activity", label: "Activity / Radar" },
  { value: "compass", label: "Compass / Navigation" },
  { value: "flame", label: "Flame / Popular" },
  { value: "gamepad", label: "Gamepad" },
  { value: "play", label: "Play Button" },
  { value: "smile", label: "Smile / Comedy" }
];
