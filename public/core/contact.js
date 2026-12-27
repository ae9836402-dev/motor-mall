// يمنع تبادل أرقام التواصل (أرقام عربية أو إنجليزية بمسافات أو شرط).
export function hasContact(text) {
  const normal = String(text).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  return /(\d[\s\-.()]*){8,}/.test(normal) || /\S+@\S+\.\S+|wa\.me|t\.me/i.test(normal);
}
