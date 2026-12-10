import { useState } from 'react'
import { Link, matchPath, useLocation } from 'react-router'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  CaretDown,
  DotsNine,
  EnvelopeSimple,
  Handshake,
  IdentificationCard,
  ImageSquare,
  Images,
  List,
  Megaphone,
  Notebook,
  Queue,
  Rows,
  ShareNetwork,
  Sparkle,
  SquaresFour,
  Trophy,
  TShirt,
  UsersThree,
  VideoCamera,
  type Icon,
} from '@phosphor-icons/react'

// The tool switcher's groups, in menu order.
const groups = [
  { id: 'sheet', label: 'From a spreadsheet' },
  { id: 'posts', label: 'Posts and profiles' },
  { id: 'video-print', label: 'Video and print' },
  { id: 'utilities', label: 'Utilities' },
] as const

type ToolGroup = (typeof groups)[number]['id']

// Listed by group, in `groups` order: the switcher shows each group's tools in
// this order, and the home page and the 404 show the whole list in it.
// Deprecated tools stay routable by direct URL but are hidden from the nav.
// Local-only tools are listed on the dev server only (they aren't in the
// deployed build at all).
export interface Tool {
  label: string
  /** What it's for, in one line: the switcher, the home page and the 404 list the tools with it. */
  blurb: string
  route: string
  icon: Icon
  group: ToolGroup
  deprecated?: boolean
  localOnly?: boolean
}

const tools: Tool[] = [
  { label: 'Market Map', blurb: 'A spreadsheet of companies as a branded market map', route: '/market-map', icon: SquaresFour, group: 'sheet' },
  { label: 'Top List', blurb: 'A spreadsheet of companies as a branded ranking', route: '/top-list', icon: Trophy, group: 'sheet' },
  { label: 'Images', blurb: 'Post images and templates, by link or by hand', route: '/images', icon: Images, group: 'posts' },
  { label: 'Partnership Post', blurb: "A partnership post: Massive with a partner's logo", route: '/partnership-post', icon: Handshake, group: 'posts' },
  { label: 'Social Posts', blurb: 'The ghostwriting queues: every post and where its image stands', route: '/social-media-post', icon: Queue, group: 'posts', localOnly: true },
  { label: 'Content Queue', blurb: "The ghostwritten posts as they'll look on LinkedIn", route: '/content-queue', icon: Rows, group: 'posts', localOnly: true },
  { label: 'Social Media Kit', blurb: 'LinkedIn and X banners, sized to upload', route: '/social-media-kit', icon: IdentificationCard, group: 'posts' },
  { label: 'Email Signature', blurb: 'Your Gmail signature, on brand, ready to paste', route: '/mail-sign', icon: EnvelopeSimple, group: 'posts' },
  { label: 'Team Photo', blurb: "The team's faces on pastel grounds", route: '/team-photo', icon: UsersThree, group: 'posts' },
  { label: 'Video', blurb: 'Videos and LinkedIn GIFs, from script to render', route: '/video', icon: VideoCamera, group: 'video-print', localOnly: true },
  { label: 'Merch', blurb: 'Buttons, stickers, tees and the rest, print-ready', route: '/merch', icon: TShirt, group: 'video-print' },
  { label: 'Gemini', blurb: 'Several Gemini chats at once, with the brand kit to paste', route: '/gemini', icon: Sparkle, group: 'utilities' },
  { label: 'Content', blurb: 'Campaign docs: scripts, briefs and shotlists', route: '/content', icon: Notebook, group: 'utilities', localOnly: true },
  { label: 'Logo Encoder', blurb: "Any image as a square PNG data URL, for a sheet's logo column", route: '/logo-encoder', icon: ImageSquare, group: 'utilities' },
  { label: 'Social Media', blurb: 'Social posts (deprecated)', route: '/social-media', icon: ShareNetwork, group: 'posts', deprecated: true },
  { label: 'Campaign Designer', blurb: 'Campaign images (deprecated)', route: '/campaign-designer', icon: Megaphone, group: 'posts', deprecated: true },
  { label: 'Dither', blurb: 'Dithered images (deprecated)', route: '/dither', icon: DotsNine, group: 'utilities', deprecated: true },
]

export const visibleTools = tools.filter((t) => !t.deprecated && (!t.localOnly || import.meta.env.DEV))

const visibleGroups = groups
  .map((g) => ({ ...g, tools: visibleTools.filter((t) => t.group === g.id) }))
  .filter((g) => g.tools.length > 0)

function useCurrentTool() {
  const { pathname } = useLocation()
  return visibleTools.find((t) => matchPath(t.route, pathname))
}

const groupLabel = 'text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-text-dim'

/**
 * Desktop: the current tool's name, which opens every tool by group, each with
 * its blurb. One button in the header however many tools there are.
 */
function ToolSwitcher() {
  const current = useCurrentTool()

  return (
    <nav aria-label="Tools" className="hidden md:flex min-w-0">
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger className="group/switcher inline-flex items-center gap-2 min-w-0 px-2.5 py-1.5 rounded-md font-body text-sm font-semibold text-text-primary outline-none transition-colors hover:bg-surface-2 data-[state=open]:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring/50">
          {current && <current.icon size={16} weight="fill" className="shrink-0 text-brand-light" />}
          <span className="truncate">{current?.label ?? 'Tools'}</span>
          <CaretDown
            size={12}
            weight="bold"
            className="shrink-0 text-text-dim transition-transform group-data-[state=open]/switcher:rotate-180"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={10}
          className="w-[36rem] p-2 columns-2 gap-x-1 rounded-xl border-border-subtle font-body shadow-xl shadow-black/40"
        >
          {visibleGroups.map((g) => (
            <DropdownMenuGroup key={g.id} className="break-inside-avoid pb-2">
              <DropdownMenuLabel className={`px-2.5 pt-2 pb-1 ${groupLabel}`}>{g.label}</DropdownMenuLabel>
              {g.tools.map((t) => {
                const active = t === current
                return (
                  <DropdownMenuItem
                    key={t.route}
                    asChild
                    className={`items-start gap-3 px-2.5 py-2 rounded-lg cursor-pointer ${
                      active ? 'bg-brand/10 focus:bg-brand/15' : 'focus:bg-surface-2'
                    }`}
                  >
                    <Link to={t.route} aria-current={active ? 'page' : undefined}>
                      <t.icon weight="fill" className="size-[18px] shrink-0 mt-0.5 text-brand-light" />
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${active ? 'text-brand-light' : 'text-text-primary'}`}>
                          {t.label}
                        </span>
                        <span className="block mt-0.5 text-[13px] leading-snug text-text-dim">
                          {t.blurb}
                          {t.localOnly && ' (dev server only)'}
                        </span>
                      </span>
                    </Link>
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  )
}

/**
 * Phones: the current tool's name and a menu button that opens the tool list,
 * by group, in a sheet.
 */
function MobileNav() {
  const [open, setOpen] = useState(false)
  const current = useCurrentTool()

  return (
    <div className="md:hidden flex flex-1 min-w-0 items-center justify-between gap-3">
      {current ? (
        <span className="flex items-center gap-2 min-w-0 text-sm font-semibold text-text-primary">
          <current.icon size={16} weight="fill" className="shrink-0 text-brand-light" />
          <span className="truncate">{current.label}</span>
        </span>
      ) : (
        <span />
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            aria-label="Open the tools menu"
            className="shrink-0 -mr-2 p-2 rounded-md text-text-dim hover:text-text-primary hover:bg-surface-2"
          >
            <List size={22} weight="bold" />
          </button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72 gap-0 bg-surface border-border-subtle p-0">
          <SheetTitle className="px-5 pt-5 pb-1 text-lg font-bold text-text-primary">Tools</SheetTitle>
          <SheetDescription className="sr-only">Go to another tool</SheetDescription>
          <nav className="flex flex-col px-3 pb-4 overflow-y-auto">
            {visibleGroups.map((g) => (
              <div key={g.id} className="flex flex-col">
                <div className={`px-3 pt-4 pb-1 ${groupLabel}`}>{g.label}</div>
                {g.tools.map((t) => {
                  const active = t === current
                  return (
                    <Link
                      key={t.route}
                      to={t.route}
                      onClick={() => setOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[15px] ${
                        active ? 'text-brand-light bg-brand/10 font-semibold' : 'text-text-mid font-medium hover:bg-surface-2'
                      }`}
                    >
                      <t.icon size={18} weight="fill" className={active ? undefined : 'text-text-dim'} />
                      {t.label}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export function Header() {
  return (
    <header
      className="px-4 md:px-6 gap-4 md:gap-5"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        paddingTop: '0.75rem',
        paddingBottom: '0.75rem',
        backgroundColor: 'rgba(10, 10, 15, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      {/* Brand */}
      <Link
        to="/"
        style={{
          display: 'flex',
          alignItems: 'center',
          textDecoration: 'none',
          flexShrink: 0,
        }}
      >
        <img src="/logo.svg" alt="Massive" style={{ height: '20px', width: 'auto' }} />
      </Link>

      {/* Divider (desktop: phones show the tool name instead) */}
      <div
        className="hidden md:block"
        style={{
          width: '1px',
          height: '18px',
          backgroundColor: 'var(--border-subtle)',
          flexShrink: 0,
        }}
      />

      <ToolSwitcher />
      <MobileNav />
    </header>
  )
}
