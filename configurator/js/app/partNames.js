// Names of parts as a person knows them. A few shapes of hardware carry a code word in the model.
import { t } from './markup.js';

const plain = () => ({
  screwHead: t('Screw head'), hingePin: t('Hinge pin'), cylinderLock: t('Lock cylinder'), windowHandle: t('Window handle'), stool: t('Door handle'),
  padlockEye: t('Padlock eye'), boltKnob: t('Bolt knob'), boltLatch: t('Sliding bolt'), wheel: t('Castor wheel'), wheelFork: t('Castor fork'), eye: t('Eye bolt'),
  'Glazing block (settingBlock)': t('Setting block (under the glass)'), 'Glazing block (spacerBlock)': t('Spacer block (beside the glass)'), 'Bärkloss (stelblokje)': t('Setting block (under the frame)'),
});

/** @param {string} name name in the model */
export const partName = (name) => plain()[name] ?? t(name);
