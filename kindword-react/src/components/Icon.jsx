const PATHS = {
  arrowDown: <path d="M12 4v16M5 13l7 7 7-7" />,
  arrowLeft: <path d="M21 12H4M11 5l-7 7 7 7" />,
  bag: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M8 7V4h8v3M2 12q10 4 20 0" /></>,
  bookmark: <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z" />,
  building: <path d="M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 2v5M16 2v5" /></>,
  chart: <path d="M4 20V10M12 20V4M20 20v-7" />,
  check: <path d="M5 12.5l5 5 9-11" />,
  checkCircle: <><circle cx="12" cy="12" r="10" /><path d="M7.5 12.5l3 3 6-7" /></>,
  chevronDown: <path d="M5 9l7 7 7-7" />,
  chevronRight: <path d="M9 5l7 7-7 7" />,
  clipboard: <><rect className="fill" x="4" y="4" width="16" height="17" rx="2" /><path d="M9 2.5h6v3H9zM8 11h8M8 15.5h5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  dots: <><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></>,
  eye: <><path d="M2 12q4-7 10-7t10 7q-4 7-10 7T2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M2 12q4-7 10-7t10 7q-4 7-10 7T2 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 3l16 18" /></>,
  file: <path d="M6 2h9l5 5v15H6zM14 2v6h6" />,
  form: <path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h7" />,
  gear: <><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.800l.1.1a2 2 0 1 1-2.900 2.900l-.1-.1a1.700 1.700 0 0 0-2.800 1.200v.1a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-2.900-1.200l-.1.1a2 2 0 1 1-2.800-2.900l.1-.1a1.700 1.700 0 0 0-1.200-2.800H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.200-2.900l-.1-.1a2 2 0 1 1 2.900-2.800l.1.1a1.700 1.700 0 0 0 2.800-1.200V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 2.900 1.200l.1-.1a2 2 0 1 1 2.800 2.900l-.1.1a1.700 1.700 0 0 0 1.200 2.800h.1a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z" /></>,
  home: <path className="fill" d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />,
  id: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="12" cy="9.5" r="2" /><path d="M8 16h8" /></>,
  mail: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  menu: <path d="M3.5 6h17M3.5 12h17M3.5 18h17" />,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20q0-6 6.5-6t6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.5M17.5 14.3q4 .7 4 5.7" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21q0-7 8-7t8 7" /></>,
  personFill: <><circle className="fill" cx="12" cy="8" r="4" /><path className="fill" d="M4 21q0-7 8-7t8 7z" /></>,
  pin: <><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2.8" /></>,
  plane: <path d="M22 2L9 15M22 2l-7 20-6-7-7-6z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  plusBig: <path d="M12 3v18M3 12h18" />,
  question: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3q-1 .5-1 1.7M12 17v.01" /></>,
  route: <><circle cx="6" cy="18" r="3" /><circle cx="18" cy="6" r="3" /><path d="M9 18h6a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6" /></>,
  search: <><circle cx="10" cy="10" r="7" /><path d="M15 15l6 6" /></>,
  searchFill: <><circle className="fill" cx="10.5" cy="10.5" r="7" /><path d="M16 16l5 5" /></>,
  bookmarkFill: <path className="fill" d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z" />,
  share: <><circle cx="18" cy="5" r="2.8" /><circle cx="6" cy="12" r="2.8" /><circle cx="18" cy="19" r="2.8" /><path d="M8.5 10.7l7-4.2M8.5 13.3l7 4.2" /></>,
  shield: <path d="M12 2.5l8 3v6q0 7-8 10-8-3-8-10v-6zM8.5 12l2.5 2.5 4.5-5" />,
  spinner: <path d="M12 3a9 9 0 1 1-9 9" />,
  suitcase: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M8 7V4h8v3" /></>,
  trend: <path d="M3 17l6-6 4 4 8-9M15 6h6v6" />,
}

export function Icon({ name }) {
  return <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>
}

export function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export function Logo({ size = 37, color = '#2457ea' }) {
  return (
    <a className="logo" href="#home">
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <path fill={color} d="M2 19a18 18 0 1 1 11 17L2 39l3-10Q2 25 2 19" />
        <path d="M12 20l6 6 11-13" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Kindword
    </a>
  )
}
