// Written by tools/school-model (npm run render). Do not edit.
import type { StaticImageData } from 'next/image';
import closeAvif from './close.avif';
import closeWebp from './close.webp';
import closePhoneAvif from './close-phone.avif';
import closePhoneWebp from './close-phone.webp';
import dawnAvif from './dawn.avif';
import dawnWebp from './dawn.webp';
import dawnPhoneAvif from './dawn-phone.avif';
import dawnPhoneWebp from './dawn-phone.webp';
import duskAvif from './dusk.avif';
import duskWebp from './dusk.webp';
import duskPhoneAvif from './dusk-phone.avif';
import duskPhoneWebp from './dusk-phone.webp';
import gateAvif from './gate.avif';
import gateWebp from './gate.webp';
import gatePhoneAvif from './gate-phone.avif';
import gatePhoneWebp from './gate-phone.webp';
import insideAvif from './inside.avif';
import insideWebp from './inside.webp';
import insidePhoneAvif from './inside-phone.avif';
import insidePhoneWebp from './inside-phone.webp';
import lastAvif from './last.avif';
import lastWebp from './last.webp';
import lastPhoneAvif from './last-phone.avif';
import lastPhoneWebp from './last-phone.webp';
import layer1Avif from './layer-1.avif';
import layer1Webp from './layer-1.webp';
import layer2Avif from './layer-2.avif';
import layer2Webp from './layer-2.webp';
import layer3Avif from './layer-3.avif';
import layer3Webp from './layer-3.webp';
import layer4Avif from './layer-4.avif';
import layer4Webp from './layer-4.webp';
import layer5Avif from './layer-5.avif';
import layer5Webp from './layer-5.webp';
import layer6Avif from './layer-6.avif';
import layer6Webp from './layer-6.webp';
import layer7Avif from './layer-7.avif';
import layer7Webp from './layer-7.webp';
import layersPhoneAvif from './layers-phone.avif';
import layersPhoneWebp from './layers-phone.webp';
import leafAvif from './leaf.avif';
import leafWebp from './leaf.webp';
import leafPhoneAvif from './leaf-phone.avif';
import leafPhoneWebp from './leaf-phone.webp';
import litAvif from './lit.avif';
import litWebp from './lit.webp';
import litPhoneAvif from './lit-phone.avif';
import litPhoneWebp from './lit-phone.webp';
import plane1Avif from './plane-1.avif';
import plane1Webp from './plane-1.webp';
import plane1PhoneAvif from './plane-1-phone.avif';
import plane1PhoneWebp from './plane-1-phone.webp';
import plane2Avif from './plane-2.avif';
import plane2Webp from './plane-2.webp';
import plane2PhoneAvif from './plane-2-phone.avif';
import plane2PhoneWebp from './plane-2-phone.webp';
import plane3Avif from './plane-3.avif';
import plane3Webp from './plane-3.webp';
import plane3PhoneAvif from './plane-3-phone.avif';
import plane3PhoneWebp from './plane-3-phone.webp';
import roomAvif from './room.avif';
import roomWebp from './room.webp';
import roomPhoneAvif from './room-phone.avif';
import roomPhoneWebp from './room-phone.webp';
import roomlitAvif from './roomlit.avif';
import roomlitWebp from './roomlit.webp';
import sealAvif from './seal.avif';
import sealWebp from './seal.webp';
import sealPhoneAvif from './seal-phone.avif';
import sealPhoneWebp from './seal-phone.webp';
import sheetAvif from './sheet.avif';
import sheetWebp from './sheet.webp';

export type Shot = { avif: StaticImageData; webp: StaticImageData };
export type Picture = Shot & { phone?: Shot };
export const pictures = {
    'close': { avif: closeAvif, webp: closeWebp, phone: { avif: closePhoneAvif, webp: closePhoneWebp } },
    'dawn': { avif: dawnAvif, webp: dawnWebp, phone: { avif: dawnPhoneAvif, webp: dawnPhoneWebp } },
    'dusk': { avif: duskAvif, webp: duskWebp, phone: { avif: duskPhoneAvif, webp: duskPhoneWebp } },
    'gate': { avif: gateAvif, webp: gateWebp, phone: { avif: gatePhoneAvif, webp: gatePhoneWebp } },
    'inside': { avif: insideAvif, webp: insideWebp, phone: { avif: insidePhoneAvif, webp: insidePhoneWebp } },
    'last': { avif: lastAvif, webp: lastWebp, phone: { avif: lastPhoneAvif, webp: lastPhoneWebp } },
    'layer-1': { avif: layer1Avif, webp: layer1Webp },
    'layer-2': { avif: layer2Avif, webp: layer2Webp },
    'layer-3': { avif: layer3Avif, webp: layer3Webp },
    'layer-4': { avif: layer4Avif, webp: layer4Webp },
    'layer-5': { avif: layer5Avif, webp: layer5Webp },
    'layer-6': { avif: layer6Avif, webp: layer6Webp },
    'layer-7': { avif: layer7Avif, webp: layer7Webp },
    'layers': { avif: layersPhoneAvif, webp: layersPhoneWebp },
    'leaf': { avif: leafAvif, webp: leafWebp, phone: { avif: leafPhoneAvif, webp: leafPhoneWebp } },
    'lit': { avif: litAvif, webp: litWebp, phone: { avif: litPhoneAvif, webp: litPhoneWebp } },
    'plane-1': { avif: plane1Avif, webp: plane1Webp, phone: { avif: plane1PhoneAvif, webp: plane1PhoneWebp } },
    'plane-2': { avif: plane2Avif, webp: plane2Webp, phone: { avif: plane2PhoneAvif, webp: plane2PhoneWebp } },
    'plane-3': { avif: plane3Avif, webp: plane3Webp, phone: { avif: plane3PhoneAvif, webp: plane3PhoneWebp } },
    'room': { avif: roomAvif, webp: roomWebp, phone: { avif: roomPhoneAvif, webp: roomPhoneWebp } },
    'roomlit': { avif: roomlitAvif, webp: roomlitWebp },
    'seal': { avif: sealAvif, webp: sealWebp, phone: { avif: sealPhoneAvif, webp: sealPhoneWebp } },
    'sheet': { avif: sheetAvif, webp: sheetWebp },
} satisfies Record<string, Picture>;
export type PictureName = keyof typeof pictures;
