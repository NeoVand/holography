export const authority = Object.freeze({
  tag: 'Analytic + numerical classical model',
  title: 'What is solved—and what is inferred',
  exact: 'The one-particle boundary profile, point-particle holonomy identities and the same-traces family use closed formulas within classical AdS₃ gravity.',
  numerical: 'For the equal-mass pair, the accessory parameter and developing map come from a boundary-value ODE solved by shooting. Step doubling and an independent separation route test the implementation, but do not prove it.',
  teaching: 'The comparison deliberately asks what selected stress-tensor one-point functions can reveal. It is a controlled inverse problem inside the model, not a simulation of a complete CFT state.',
  limits: 'The lab omits quantum and finite-c corrections, interactions beyond point defects and measurements of higher-point functions. Its classroom effectiveness is untested, and no priority or experimental evidence is claimed.',
  sources: Object.freeze([
    Object.freeze({label: 'Hulík, Procházka and Raeymaekers (2017)', url: 'https://doi.org/10.1007/JHEP03(2017)129'}),
    Object.freeze({label: 'Gundlach (2024)', url: 'https://doi.org/10.1103/PhysRevD.110.045023'})
  ])
});

const methods = Object.freeze({
  pair: 'Numerical boundary-value solve',
  single: 'Closed-form solution',
  binary: 'Exact holonomy family'
});

export function methodFor(mode) {
  if (!(mode in methods)) throw new RangeError('Unknown orbit mode: ' + mode);
  return methods[mode];
}
