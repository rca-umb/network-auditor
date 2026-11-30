import { archer } from './archer.mjs';
import { asus } from './asus.mjs';
import { xfinity } from './xfinity.mjs';
import { nest } from './nest.mjs';
import { eero } from './eero.mjs';
import { unifi } from './unifi.mjs';
import { genie, nighthawk, orbi } from './netgear.mjs';
import { deco, linksys, arris, fritz } from './retail.mjs';
import { att, centurylink, cox, spectrum, starlink, tmobile, verizon, verizon5g } from './providers.mjs';
import { other } from './other.mjs';

export const guideGroups = [
  { name: 'Routers and mesh systems', guides: [arris, asus, eero, fritz, nest, linksys, genie, nighthawk, orbi, archer, deco, unifi] },
  { name: 'Internet provider equipment', guides: [att, centurylink, cox, spectrum, starlink, tmobile, verizon, verizon5g, xfinity] },
];

export { other };
export const guides = [...guideGroups.flatMap(group => group.guides), other];
