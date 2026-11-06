/* =========================================================
   FILE: src/components/icons/Icons.jsx
   PURPOSE: Set de iconos SVG propios de LINced (trazo fino, estilo
   profesional y consistente). Evita depender de una librería externa
   para no alterar package.json, y evita cualquier uso de emojis.
   ========================================================= */

import React from "react";

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const Svg = ({ size = 18, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} {...rest}>
    {children}
  </svg>
);

export const HomeIcon = (p) => (
  <Svg {...p}>
    <path d="M3.5 10.5 12 3.5l8.5 7" />
    <path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-5.5a2 2 0 0 1 2-2v0a2 2 0 0 1 2 2V21h3.5a1 1 0 0 0 1-1V9.5" />
  </Svg>
);

export const FolderIcon = (p) => (
  <Svg {...p}>
    <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.2a1.5 1.5 0 0 1 1.13.51l1.1 1.24A1.5 1.5 0 0 0 12.56 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5A1.5 1.5 0 0 1 3.5 17.5Z" />
  </Svg>
);

export const StarIcon = ({ filled, ...p }) => (
  <Svg {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 3.8l2.47 5.1 5.53.75-4 3.98.98 5.62L12 16.6l-4.98 2.65.98-5.62-4-3.98 5.53-.75Z" />
  </Svg>
);

export const FileTextIcon = (p) => (
  <Svg {...p}>
    <path d="M7 3.5h7l4 4V19.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" />
    <path d="M14 3.5V8h4.2" />
    <path d="M8.7 12.2h6.6M8.7 15.4h6.6M8.7 9h3" />
  </Svg>
);

export const TrashIcon = (p) => (
  <Svg {...p}>
    <path d="M4.5 6.5h15" />
    <path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5" />
    <path d="M6.5 6.5 7.3 19a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12.5" />
    <path d="M10.2 10.5v6M13.8 10.5v6" />
  </Svg>
);

export const BellIcon = (p) => (
  <Svg {...p}>
    <path d="M6 9.5a6 6 0 1 1 12 0c0 4 1.3 5.5 1.3 5.5H4.7S6 13.5 6 9.5Z" />
    <path d="M10.3 18.5a1.9 1.9 0 0 0 3.4 0" />
  </Svg>
);

export const SettingsIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 13a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.56V19a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.96 17.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 13a1.7 1.7 0 0 0-1.56-1.04H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 6.96a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 8.96 2.6a1.7 1.7 0 0 0 1.04-1.56V1a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.04 2.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 6.96c.13.62.62 1.13 1.56 1.04H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 13Z" opacity="0" />
    <path d="M12 4.5V3M12 21v-1.5M4.5 12H3M21 12h-1.5M6.2 6.2 5.1 5.1M18.9 18.9l-1.1-1.1M6.2 17.8l-1.1 1.1M18.9 5.1l-1.1 1.1" />
  </Svg>
);

export const SearchIcon = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-3.6-3.6" />
  </Svg>
);

export const SunIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
  </Svg>
);

export const MoonIcon = (p) => (
  <Svg {...p}>
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />
  </Svg>
);

export const ChevronDownIcon = (p) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const ChevronRightIcon = (p) => (
  <Svg {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const PlusIcon = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const MoreVerticalIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="5.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="12" cy="18.5" r="1.15" fill="currentColor" stroke="none" />
  </Svg>
);

export const ExternalLinkIcon = (p) => (
  <Svg {...p}>
    <path d="M9 5.5H6.5A1.5 1.5 0 0 0 5 7v10.5A1.5 1.5 0 0 0 6.5 19H17a1.5 1.5 0 0 0 1.5-1.5V15" />
    <path d="M13.5 4.5H19v5.5M19 4.5 11 12.5" />
  </Svg>
);

export const XIcon = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const CheckIcon = (p) => (
  <Svg {...p}>
    <path d="M5 12.5 9.5 17 19 7" />
  </Svg>
);

export const ClockIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);

export const ArrowLeftIcon = (p) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
);

export const ArrowRightIcon = (p) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const LogOutIcon = (p) => (
  <Svg {...p}>
    <path d="M9 20H6a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 6 4h3" />
    <path d="M15.5 16.5 20 12l-4.5-4.5M20 12H9" />
  </Svg>
);

export const UserIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="8.2" r="3.5" />
    <path d="M4.8 19.5a7.2 7.2 0 0 1 14.4 0" />
  </Svg>
);

export const GridIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
  </Svg>
);

export const CodeIcon = (p) => (
  <Svg {...p}>
    <path d="m9 8-4.5 4L9 16M15 8l4.5 4L15 16" />
  </Svg>
);

export const DatabaseIcon = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="6" rx="7" ry="2.6" />
    <path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" />
    <path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" />
  </Svg>
);

export const LayersIcon = (p) => (
  <Svg {...p}>
    <path d="m12 3.5 8 4.3-8 4.3-8-4.3Z" />
    <path d="m4 12.2 8 4.3 8-4.3M4 16.4l8 4.3 8-4.3" />
  </Svg>
);

export const SmartphoneIcon = (p) => (
  <Svg {...p}>
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 17.7h2" />
  </Svg>
);

export const MailIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="1.8" />
    <path d="m4.5 7 7.2 5.6a1.2 1.2 0 0 0 1.5 0L20.4 7" />
  </Svg>
);

export const PhoneIcon = (p) => (
  <Svg {...p}>
    <path d="M5.3 4.2h3l1.3 3.9L7.7 9.8a11.3 11.3 0 0 0 5.5 5.5l1.7-1.9 3.9 1.3v3a1.3 1.3 0 0 1-1.4 1.3A15.8 15.8 0 0 1 4 5.6a1.3 1.3 0 0 1 1.3-1.4Z" />
  </Svg>
);

export const BriefcaseIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="7.5" width="17" height="11.5" rx="1.6" />
    <path d="M8.5 7.5V6a1.6 1.6 0 0 1 1.6-1.6h3.8A1.6 1.6 0 0 1 15.5 6v1.5" />
    <path d="M3.5 12.5h17" />
  </Svg>
);

export const MenuIcon = (p) => (
  <Svg {...p}>
    <path d="M4 6.5h16M4 12h16M4 17.5h16" />
  </Svg>
);

export const UploadIcon = (p) => (
  <Svg {...p}>
    <path d="M12 15.5V4M8 8l4-4 4 4" />
    <path d="M4.5 15.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" />
  </Svg>
);

export const DownloadIcon = (p) => (
  <Svg {...p}>
    <path d="M12 4v11.5M8 11.5l4 4 4-4" />
    <path d="M4.5 16.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" />
  </Svg>
);

export const LinkIcon = (p) => (
  <Svg {...p}>
    <path d="M9.5 14.5 14.5 9.5" />
    <path d="M11.2 6.7 13 5a3.3 3.3 0 1 1 4.7 4.7l-1.9 1.9M12.8 17.3 11 19a3.3 3.3 0 1 1-4.7-4.7l1.9-1.9" />
  </Svg>
);

export const AlertTriangleIcon = (p) => (
  <Svg {...p}>
    <path d="M10.4 4.3a1.9 1.9 0 0 1 3.2 0l7.7 13.2a1.9 1.9 0 0 1-1.6 2.8H4.3a1.9 1.9 0 0 1-1.6-2.8Z" />
    <path d="M12 9.5v4M12 16.7h.01" />
  </Svg>
);

export const RotateIcon = (p) => (
  <Svg {...p}>
    <path d="M4 4.5v5h5" />
    <path d="M4.6 14.5a8 8 0 1 0 1.8-8.7L4 9.5" />
  </Svg>
);

export const InfoIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.2M12 8v.01" />
  </Svg>
);

export const QuoteIcon = (p) => (
  <Svg {...p} strokeWidth={1.4}>
    <path d="M7.5 8.5c-2 .6-3 2.1-3 4.2 0 1.9 1.3 3.3 3 3.3s3-1.3 3-3.1c0-1.6-1.1-2.8-2.6-3M16.5 8.5c-2 .6-3 2.1-3 4.2 0 1.9 1.3 3.3 3 3.3s3-1.3 3-3.1c0-1.6-1.1-2.8-2.6-3" />
  </Svg>
);

export const CameraIcon = (p) => (
  <Svg {...p}>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1-1.7A1.5 1.5 0 0 1 9.8 4.5h4.4a1.5 1.5 0 0 1 1.3.8L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5Z" />
    <circle cx="12" cy="13" r="3.2" />
  </Svg>
);

export const RefreshIcon = (p) => (
  <Svg {...p}>
    <path d="M20 11a8 8 0 0 0-14.6-4.4M4 13a8 8 0 0 0 14.6 4.4" />
    <path d="M5 3v4h4M19 21v-4h-4" />
  </Svg>
);

export const ChevronLeftIcon = (p) => (
  <Svg {...p}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
);

export const CalendarIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" />
    <path d="M7.5 13.2h.01M12 13.2h.01M16.5 13.2h.01M7.5 16.6h.01M12 16.6h.01M16.5 16.6h.01" strokeWidth="2.4" />
  </Svg>
);

export const ClipboardIcon = (p) => (
  <Svg {...p}>
    <rect x="5.5" y="4.5" width="13" height="17" rx="1.8" />
    <path d="M9 4.5V4a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4v.5" />
    <path d="M8.7 11h6.6M8.7 14.5h6.6M8.7 18h4" />
  </Svg>
);

export const NoteIcon = (p) => (
  <Svg {...p}>
    <path d="M6 3.5h9L19.5 8v11a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z" />
    <path d="M14.5 3.5V8h5" />
    <path d="M8 12.5h6M8 16h4" />
  </Svg>
);

export const UsersIcon = (p) => (
  <Svg {...p}>
    <circle cx="9" cy="8.3" r="3.1" />
    <path d="M3.3 19.2a5.7 5.7 0 0 1 11.4 0" />
    <path d="M15.5 5.3a3.1 3.1 0 0 1 0 6" />
    <path d="M17.2 13.6a5.7 5.7 0 0 1 3.5 5.6" />
  </Svg>
);

export const PaperclipIcon = (p) => (
  <Svg {...p}>
    <path d="M8 12.5 15.2 5.3a3 3 0 0 1 4.2 4.2l-8.5 8.5a5 5 0 1 1-7-7l7.6-7.6" />
  </Svg>
);

export const ImageIcon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.6" />
    <path d="m5 17 4.5-4.5a1.8 1.8 0 0 1 2.5 0l1 1M13.5 15l1.7-1.7a1.8 1.8 0 0 1 2.5 0L20 15.6" />
  </Svg>
);

export const CameraSmallIcon = (p) => (
  <Svg {...p}>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1-1.7A1.5 1.5 0 0 1 9.8 4.5h4.4a1.5 1.5 0 0 1 1.3.8L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5Z" />
    <circle cx="12" cy="13" r="3.2" />
  </Svg>
);

export const LinkExternalPlainIcon = (p) => (
  <Svg {...p}>
    <path d="M9 5.5H6.5A1.5 1.5 0 0 0 5 7v10.5A1.5 1.5 0 0 0 6.5 19H17a1.5 1.5 0 0 0 1.5-1.5V15" />
    <path d="M13.5 4.5H19v5.5M19 4.5 11 12.5" />
  </Svg>
);

export const ShareIcon = (p) => (
  <Svg {...p}>
    <circle cx="18" cy="5.5" r="2.3" />
    <circle cx="6" cy="12" r="2.3" />
    <circle cx="18" cy="18.5" r="2.3" />
    <path d="m8.1 10.8 7.8-4.4M8.1 13.2l7.8 4.4" />
  </Svg>
);

export const CopyIcon = (p) => (
  <Svg {...p}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
    <path d="M15.5 8.5V6.5A2 2 0 0 0 13.5 4.5h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Svg>
);

export const PencilIcon = (p) => (
  <Svg {...p}>
    <path d="M14.5 4.5 19.5 9.5 8.2 20.8 3.2 21.8l1-5Z" />
    <path d="m12.5 6.5 5 5" />
  </Svg>
);

export const EyeIcon = (p) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const LockIcon = (p) => (
  <Svg {...p}>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" />
    <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" />
  </Svg>
);

export const RocketIcon = (p) => (
  <Svg {...p}>
    <path d="M13.5 3.5c3 0 5.5 3.5 4.8 8-4 .3-8.3-2.5-8.3-6.3 0-.7 1.6-1.7 3.5-1.7Z" />
    <path d="M10 13.5 6 15l1.5-4c1.6-4 5.5-7 10-7-0 4.5-3 8.4-7 10Z" />
    <path d="M8.3 15.7c0 1.7-1.3 3-3 3-.3-1.7.4-3.6 1-4.3.7.4 1.6.9 2 1.3Z" />
    <circle cx="14" cy="8" r="1.4" />
  </Svg>
);

export const Rows3Icon = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2" />
    <rect x="3.5" y="10" width="17" height="4.5" rx="1.2" />
    <rect x="3.5" y="15.5" width="17" height="4.5" rx="1.2" />
  </Svg>
);

export const MaximizeIcon = (p) => (
  <Svg {...p}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
  </Svg>
);

export const MinimizeIcon = (p) => (
  <Svg {...p}>
    <path d="M4 14h6m0 0v6m0-6L3 21m17-7h-6m0 0v6m0-6 7 7M14 4v6m0 0h6m-6 0 7-7M4 10h6m0 0V4m0 6L3 3" />
  </Svg>
);

export const MinusIcon = (p) => (
  <Svg {...p}>
    <path d="M5 12h14" />
  </Svg>
);

export const BookmarkIcon = (p) => (
  <Svg {...p}>
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </Svg>
);

export const FolderPlusIcon = (p) => (
  <Svg {...p}>
    <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.2a1.5 1.5 0 0 1 1.13.51l1.1 1.24A1.5 1.5 0 0 0 12.56 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5A1.5 1.5 0 0 1 3.5 17.5Z" />
    <path d="M12 10.5v5M9.5 13h5" />
  </Svg>
);

export const ListIcon = (p) => (
  <Svg {...p}>
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" strokeWidth="2.5" />
    <line x1="3" y1="12" x2="3.01" y2="12" strokeWidth="2.5" />
    <line x1="3" y1="18" x2="3.01" y2="18" strokeWidth="2.5" />
  </Svg>
);

export const MoveIcon = (p) => (
  <Svg {...p}>
    <polyline points="5 9 2 12 5 15" />
    <polyline points="9 5 12 2 15 5" />
    <polyline points="15 19 12 22 9 19" />
    <polyline points="19 9 22 12 19 15" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <line x1="12" y1="2" x2="12" y2="22" />
  </Svg>
);

export const MessageSquareIcon = (p) => (
  <Svg {...p}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </Svg>
);

export const CheckSquareIcon = (p) => (
  <Svg {...p}>
    <polyline points="9 11 12 14 22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </Svg>
);

export const SquareIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
  </Svg>
);

export const FlagIcon = (p) => (
  <Svg {...p}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </Svg>
);

export const ShieldIcon = (p) => (
  <Svg {...p}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </Svg>
);

export const FilterIcon = (p) => (
  <Svg {...p}>
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </Svg>
);

export const HardDriveIcon = (p) => (
  <Svg {...p}>
    <line x1="22" y1="12" x2="2" y2="12" />
    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    <line x1="6" y1="16" x2="6.01" y2="16" strokeWidth="2.5" />
    <line x1="10" y1="16" x2="10.01" y2="16" strokeWidth="2.5" />
  </Svg>
);

export const BanIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="10" />
    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
  </Svg>
);

export const FileSpreadsheetIcon = (p) => (
  <Svg {...p}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M8 13h8M8 17h8M12 10v10" />
  </Svg>
);

export const FolderUpIcon = (p) => (
  <Svg {...p}>
    <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
    <path d="M12 10v6M9 13l3-3 3 3" />
  </Svg>
);

export const SortAscIcon = (p) => (
  <Svg {...p}>
    <path d="M11 5h10M11 9h7M11 13h4M3 17l3 3 3-3M6 18V4" />
  </Svg>
);

export const SlidersIcon = (p) => (
  <Svg {...p}>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </Svg>
);





