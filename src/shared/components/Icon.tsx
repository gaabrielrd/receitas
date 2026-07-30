import type { CSSProperties, HTMLAttributes } from 'react';

import add from '@material-symbols/svg-400/rounded/add.svg';
import arrowBack from '@material-symbols/svg-400/rounded/arrow_back.svg';
import arrowDownward from '@material-symbols/svg-400/rounded/arrow_downward.svg';
import arrowForward from '@material-symbols/svg-400/rounded/arrow_forward.svg';
import arrowUpward from '@material-symbols/svg-400/rounded/arrow_upward.svg';
import autoAwesome from '@material-symbols/svg-400/rounded/robot_2.svg';
import checkCircle from '@material-symbols/svg-400/rounded/check_circle.svg';
import cloudOff from '@material-symbols/svg-400/rounded/cloud_off.svg';
import cloudSync from '@material-symbols/svg-400/rounded/cloud_sync.svg';
import deleteIcon from '@material-symbols/svg-400/rounded/delete.svg';
import edit from '@material-symbols/svg-400/rounded/edit.svg';
import error from '@material-symbols/svg-400/rounded/error.svg';
import group from '@material-symbols/svg-400/rounded/group.svg';
import inbox from '@material-symbols/svg-400/rounded/inbox.svg';
import installDesktop from '@material-symbols/svg-400/rounded/install_desktop.svg';
import login from '@material-symbols/svg-400/rounded/login.svg';
import logout from '@material-symbols/svg-400/rounded/logout.svg';
import moreHoriz from '@material-symbols/svg-400/rounded/more_horiz.svg';
import expandMore from '@material-symbols/svg-400/rounded/keyboard_arrow_down.svg';
import photoLibrary from '@material-symbols/svg-400/rounded/photo_library.svg';
import playArrow from '@material-symbols/svg-400/rounded/play_arrow.svg';
import palette from '@material-symbols/svg-400/rounded/palette.svg';
import progressActivity from '@material-symbols/svg-400/rounded/progress_activity.svg';
import refresh from '@material-symbols/svg-400/rounded/refresh.svg';
import route from '@material-symbols/svg-400/rounded/route.svg';
import download from '@material-symbols/svg-400/rounded/download.svg';
import skillet from '@material-symbols/svg-400/rounded/skillet.svg';
import shieldPerson from '@material-symbols/svg-400/rounded/shield_person.svg';
import soupKitchen from '@material-symbols/svg-400/rounded/soup_kitchen.svg';
import stop from '@material-symbols/svg-400/rounded/stop.svg';
import undo from '@material-symbols/svg-400/rounded/undo.svg';

import styles from './Icon.module.css';

const icons = {
  add,
  arrow_back: arrowBack,
  arrow_downward: arrowDownward,
  arrow_forward: arrowForward,
  arrow_upward: arrowUpward,
  auto_awesome: autoAwesome,
  check_circle: checkCircle,
  cloud_off: cloudOff,
  cloud_sync: cloudSync,
  delete: deleteIcon,
  edit,
  error,
  expand_more: expandMore,
  group,
  inbox,
  install_desktop: installDesktop,
  login,
  logout,
  more_horiz: moreHoriz,
  palette,
  photo_library: photoLibrary,
  play_arrow: playArrow,
  progress_activity: progressActivity,
  refresh,
  route,
  download,
  skillet,
  shield_person: shieldPerson,
  soup_kitchen: soupKitchen,
  stop,
  undo,
} as const;

export type IconName = keyof typeof icons;

export interface IconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label?: string;
  name: IconName;
  size?: 'small' | 'medium' | 'large';
}

export function Icon({ label, name, size = 'medium', className, style, ...rest }: IconProps) {
  const classes = [styles.icon, styles[size], className].filter(Boolean).join(' ');
  const iconStyle = {
    ...style,
    '--icon-source': `url("${icons[name]}")`,
  } as CSSProperties;

  return (
    <span
      className={classes}
      style={iconStyle}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      {...rest}
    />
  );
}
