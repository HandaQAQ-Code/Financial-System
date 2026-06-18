import { h } from 'vue'

const iconPaths = {
  alert: ['M12 3 21 19H3L12 3Z', 'M12 9V13', 'M12 16H12.01'],
  arrows: ['M7 7H19', 'M15 3L19 7L15 11', 'M17 17H5', 'M9 13L5 17L9 21'],
  badge: ['M12 3L15 6L19 7L20 11L19 15L15 16L12 19L9 16L5 15L4 11L5 7L9 6L12 3Z', 'M8.5 12L11 14.5L16 9.5'],
  banknote: ['M4 7H20V17H4V7Z', 'M8 12H8.01', 'M16 12H16.01', 'M12 9.5C13.1 9.5 14 10.4 14 12C14 13.6 13.1 14.5 12 14.5C10.9 14.5 10 13.6 10 12C10 10.4 10.9 9.5 12 9.5Z'],
  blocks: ['M4 4H10V10H4V4Z', 'M14 4H20V10H14V4Z', 'M4 14H10V20H4V14Z', 'M14 14H20V20H14V14Z'],
  bot: ['M7 9H17V17H7V9Z', 'M9 9V6', 'M15 9V6', 'M10 13H10.01', 'M14 13H14.01', 'M10 16H14'],
  building: ['M5 20V6L12 3L19 6V20', 'M8 9H10', 'M14 9H16', 'M8 13H10', 'M14 13H16', 'M11 20V16H13V20'],
  check: ['M20 6L9 17L4 12'],
  coin: ['M12 5C16.4 5 20 6.8 20 9V15C20 17.2 16.4 19 12 19C7.6 19 4 17.2 4 15V9C4 6.8 7.6 5 12 5Z', 'M4 9C4 11.2 7.6 13 12 13C16.4 13 20 11.2 20 9', 'M12 8V16'],
  clipboard: ['M8 5H6C5 5 4 6 4 7V19C4 20 5 21 6 21H18C19 21 20 20 20 19V7C20 6 19 5 18 5H16', 'M9 3H15V7H9V3Z', 'M8 13L11 16L16 11'],
  download: ['M12 4V15', 'M8 11L12 15L16 11', 'M5 19H19'],
  file: ['M6 3H14L20 9V21H6V3Z', 'M14 3V9H20', 'M9 15L11 17L16 12'],
  landmark: ['M4 10L12 4L20 10', 'M5 20H19', 'M7 10V18', 'M12 10V18', 'M17 10V18'],
  link: ['M10 13A4 4 0 0 1 10 7L12 5A4 4 0 0 1 18 11L16 13', 'M14 11A4 4 0 0 1 14 17L12 19A4 4 0 0 1 6 13L8 11'],
  lock: ['M6 11H18V21H6V11Z', 'M8 11V8A4 4 0 0 1 16 8V11', 'M12 15V17'],
  refresh: ['M20 6V11H15', 'M4 18V13H9', 'M18 11A7 7 0 0 0 6 8', 'M6 13A7 7 0 0 0 18 16'],
  reset: ['M7 7H4V4', 'M5 11A7 7 0 1 1 7 18', 'M4 7L8 11'],
  search: ['M11 18A7 7 0 1 0 11 4A7 7 0 0 0 11 18Z', 'M16 16L21 21'],
  shield: ['M12 3L20 6V11C20 16 16.5 19 12 21C7.5 19 4 16 4 11V6L12 3Z', 'M8.5 12L11 14.5L16 9.5'],
  store: ['M5 10H19L18 20H6L5 10Z', 'M7 10V7A5 5 0 0 1 17 7V10'],
  wallet: ['M4 7H18A2 2 0 0 1 20 9V19H4V7Z', 'M4 7V5H17', 'M15 14H20']
}

function createIcon(name) {
  return {
    props: {
      size: { type: Number, default: 18 }
    },
    setup(props) {
      return () =>
        h(
          'svg',
          {
            class: 'local-icon',
            width: props.size,
            height: props.size,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'aria-hidden': 'true'
          },
          iconPaths[name].map((d) => h('path', { d }))
        )
    }
  }
}

export const Icons = {
  AlertTriangle: createIcon('alert'),
  ArrowRightLeft: createIcon('arrows'),
  BadgeCheck: createIcon('badge'),
  Banknote: createIcon('banknote'),
  Blocks: createIcon('blocks'),
  Bot: createIcon('bot'),
  Building2: createIcon('building'),
  CheckCircle2: createIcon('check'),
  CircleDollarSign: createIcon('coin'),
  ClipboardCheck: createIcon('clipboard'),
  Download: createIcon('download'),
  FileCheck2: createIcon('file'),
  Landmark: createIcon('landmark'),
  Link2: createIcon('link'),
  LockKeyhole: createIcon('lock'),
  RefreshCw: createIcon('refresh'),
  RotateCcw: createIcon('reset'),
  ShieldCheck: createIcon('shield'),
  Store: createIcon('store'),
  UserRoundSearch: createIcon('search'),
  Wallet: createIcon('wallet')
}
