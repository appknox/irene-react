import { akMT } from '@irene/translations/intl';

/*
  What each kind of personal data is called.

  The API names a switch `pii_<something>`; the name it reads by is listed
  here, so a key the translations do not hold fails the build rather than
  rendering as its own id.
*/
export const PII_TYPE_LABELS: Record<string, string> = {
  globalCreditCard: akMT('privacyModule.piiTypes.globalCreditCard'),
  globalCrypto: akMT('privacyModule.piiTypes.globalCrypto'),
  globalDateTime: akMT('privacyModule.piiTypes.globalDateTime'),
  globalEmailAddress: akMT('privacyModule.piiTypes.globalEmailAddress'),
  globalIbanCode: akMT('privacyModule.piiTypes.globalIbanCode'),
  globalIpAddress: akMT('privacyModule.piiTypes.globalIpAddress'),
  globalNrp: akMT('privacyModule.piiTypes.globalNrp'),
  globalLocation: akMT('privacyModule.piiTypes.globalLocation'),
  globalPerson: akMT('privacyModule.piiTypes.globalPerson'),
  globalPhoneNumber: akMT('privacyModule.piiTypes.globalPhoneNumber'),
  globalUrl: akMT('privacyModule.piiTypes.globalUrl'),
  globalOrganization: akMT('privacyModule.piiTypes.globalOrganization'),
  usBankNumber: akMT('privacyModule.piiTypes.usBankNumber'),
  usDriverLicense: akMT('privacyModule.piiTypes.usDriverLicense'),
  usItin: akMT('privacyModule.piiTypes.usItin'),
  usPassport: akMT('privacyModule.piiTypes.usPassport'),
  usSsn: akMT('privacyModule.piiTypes.usSsn'),
  ukNhs: akMT('privacyModule.piiTypes.ukNhs'),
  ukNino: akMT('privacyModule.piiTypes.ukNino'),
  esNif: akMT('privacyModule.piiTypes.esNif'),
  esNie: akMT('privacyModule.piiTypes.esNie'),
  itFiscalCode: akMT('privacyModule.piiTypes.itFiscalCode'),
  itDriverLicense: akMT('privacyModule.piiTypes.itDriverLicense'),
  itVatCode: akMT('privacyModule.piiTypes.itVatCode'),
  itPassport: akMT('privacyModule.piiTypes.itPassport'),
  itIdentityCard: akMT('privacyModule.piiTypes.itIdentityCard'),
  plPesel: akMT('privacyModule.piiTypes.plPesel'),
  sgNricFin: akMT('privacyModule.piiTypes.sgNricFin'),
  sgUen: akMT('privacyModule.piiTypes.sgUen'),
  auAbn: akMT('privacyModule.piiTypes.auAbn'),
  auAcn: akMT('privacyModule.piiTypes.auAcn'),
  auTfn: akMT('privacyModule.piiTypes.auTfn'),
  auMedicare: akMT('privacyModule.piiTypes.auMedicare'),
  inPan: akMT('privacyModule.piiTypes.inPan'),
  inAadhaar: akMT('privacyModule.piiTypes.inAadhaar'),
  inVehicleRegistration: akMT('privacyModule.piiTypes.inVehicleRegistration'),
  inVoter: akMT('privacyModule.piiTypes.inVoter'),
  inPassport: akMT('privacyModule.piiTypes.inPassport'),
  inGstin: akMT('privacyModule.piiTypes.inGstin'),
  fiPersonalIdentityCode: akMT('privacyModule.piiTypes.fiPersonalIdentityCode'),
  krRrn: akMT('privacyModule.piiTypes.krRrn'),
  thTnin: akMT('privacyModule.piiTypes.thTnin'),
} as const;
