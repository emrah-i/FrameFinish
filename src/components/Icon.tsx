import { faBars, faCheck, faChevronRight, faClock, faEnvelope, faLocationDot, faPhone, faPlus, faStar, faXmark } from '@fortawesome/free-solid-svg-icons';
import { For } from 'solid-js';

const icons = {
  'chevron-right': faChevronRight,
  menu: faBars,
  close: faXmark,
  clock: faClock,
  check: faCheck,
  pin: faLocationDot,
  mail: faEnvelope,
  phone: faPhone,
  plus: faPlus,
  star: faStar,
  // Font Awesome Free Brands 7.3.1, CC BY 4.0.
  facebook: { iconName: 'facebook-f', icon: [320, 512, [], '', 'M80 299.3l0 212.7 116 0 0-212.7 86.5 0 18-97.8-104.5 0 0-34.6c0-51.7 20.3-71.5 72.7-71.5 16.3 0 29.4 .4 37 1.2l0-88.7C291.4 4 256.4 0 236.2 0 129.3 0 80 50.5 80 159.4l0 42.1-66 0 0 97.8 66 0z'] },
  linkedin: { iconName: 'linkedin-in', icon: [448, 512, [], '', 'M100.3 448l-92.9 0 0-299.1 92.9 0 0 299.1zM53.8 108.1C24.1 108.1 0 83.5 0 53.8 0 39.5 5.7 25.9 15.8 15.8s23.8-15.8 38-15.8 27.9 5.7 38 15.8 15.8 23.8 15.8 38c0 29.7-24.1 54.3-53.8 54.3zM447.9 448l-92.7 0 0-145.6c0-34.7-.7-79.2-48.3-79.2-48.3 0-55.7 37.7-55.7 76.7l0 148.1-92.8 0 0-299.1 89.1 0 0 40.8 1.3 0c12.4-23.5 42.7-48.3 87.9-48.3 94 0 111.3 61.9 111.3 142.3l0 164.3-.1 0z'] },
} as const;

const viewBoxes: Partial<Record<keyof typeof icons, string>> = {
  linkedin: '0 0 448 448',
};

export function Icon(props: { name: keyof typeof icons; size?: number }) {
  const icon = () => icons[props.name];
  const dimensions = () => icon().icon;
  const size = () => props.size ?? 18;
  return <svg aria-hidden="true" data-icon={icon().iconName} width={size()} height={size()}
    viewBox={viewBoxes[props.name] ?? `0 0 ${dimensions()[0]} ${dimensions()[1]}`} fill="currentColor">
    <For each={[dimensions()[4]].flat()}>{path => <path d={path} />}</For>
  </svg>;
}
