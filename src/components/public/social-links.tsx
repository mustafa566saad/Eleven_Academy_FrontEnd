const links = [
  {
    name: "WhatsApp",
    href: "https://wa.me/201011024763",
    icon: <>
      <path fill="none" stroke="currentColor" strokeWidth="1.9" d="M3.7 17.2a9.6 9.6 0 1 1 3.5 3.3L2 22z" />
      <path d="M8.3 6.8c-.5 0-1.6 1.1-1.6 2.5 0 2.8 4.3 7.8 8.2 7.8 1.6 0 2.8-1.2 2.8-2.6 0-.3-2.6-1.6-2.9-1.6-.4 0-1.1 1.5-1.6 1.4-1.5-.6-3-2-3.6-3.3-.1-.4 1.1-1.2 1-1.7l-1-2.3c-.2-.3-.8-.2-1.3-.2Z" />
    </>,
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/share/1Ddjam2QcD/",
    icon: <path d="M22.5 12a10.5 10.5 0 1 0-12.2 10.36v-7.33H7.65V12h2.65V9.7c0-2.65 1.58-4.12 4-4.12 1.18 0 2.4.21 2.4.21v2.6h-1.36c-1.32 0-1.74.82-1.74 1.65V12h2.94l-.47 3.03H13.6v7.35A10.5 10.5 0 0 0 22.5 12Z" />,
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/elevenacademy.eg?jplx=MW45bzludGowbWkwNA==",
    icon: <>
      <g stroke="currentColor" strokeWidth="2" fill="none">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.5" />
      </g>
      <circle cx="17.7" cy="6.3" r="1.3" />
    </>,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/eleven-academy-11/",
    icon: <path fillRule="evenodd" d="M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4q0-2 2-2Zm2.5 2.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 1 0 0-3.6ZM5 9.5V19h3V9.5Zm5 0V19h3v-5c0-2.7 3.4-3 3.4 0v5h3v-5.7c0-4.8-4.7-4.9-6.5-2.5V9.5Z" />,
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@elevenacademy1?_r=1&_t=ZS-9CaaygMqenM",
    icon: <path d="M13 2h3.5a5.6 5.6 0 0 0 5.4 5.4V11a9 9 0 0 1-5.4-1.8v6.4A6.8 6.8 0 1 1 11 8.93v3.75a3.2 3.2 0 1 0 2 2.92Z" />,
  },
];

export function SocialLinks() {
  return (
    <ul className="flex flex-wrap gap-2">
      {links.map(({ name, href, icon }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={name}
            title={name}
            className="grid place-items-center rounded-full text-eleven-alabaster transition-colors hover:bg-eleven-mint/10 hover:text-eleven-mint focus-visible:outline-2 focus-visible:outline-eleven-mint size-11 border border-eleven-teal/60"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
              {icon}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
