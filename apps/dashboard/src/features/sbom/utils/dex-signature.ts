/** The names of the one-letter types a DEX signature uses. */
const PRIMITIVE_NAMES: Record<string, string | undefined> = {
  V: 'void',
  Z: 'boolean',
  B: 'byte',
  S: 'short',
  C: 'char',
  I: 'int',
  J: 'long',
  F: 'float',
  D: 'double',
};

/** `Lcom/example/Parser;->parse(Ljava/lang/String;)V`: the class, the method and the parameters. */
const DEX_SIGNATURE = /^L([^;]+);->([^()]+)(\(.*)?$/;

/** One parameter type: its array marks, then a class up to its semicolon, or one letter. */
const DEX_TYPE = /(\[*)(?:L([^;]*);?|([^[]|$))/y;

const dotted = (name: string) => name.replaceAll('/', '.').replaceAll('$', '.');

/** The parts of a DEX signature, or `null` for a signature of another kind. */
export function parseDexSignature(signature: string) {
  const match = DEX_SIGNATURE.exec(signature);

  if (!match) {
    return null;
  }

  const [, owner = '', name = '', params = ''] = match;

  return { owner, name, params };
}

/** The parameter types between the brackets, as Java writes them. */
function parameterTypes(params: string): string[] {
  const end = params.indexOf(')');
  const list = params.slice(1, end === -1 ? undefined : end);
  const types: string[] = [];

  DEX_TYPE.lastIndex = 0;

  while (DEX_TYPE.lastIndex < list.length) {
    const [, arrays = '', className, letter = ''] = DEX_TYPE.exec(list) ?? [];
    const type = className === undefined ? (PRIMITIVE_NAMES[letter] ?? letter) : dotted(className);

    types.push(`${type}${'[]'.repeat(arrays.length)}`);
  }

  return types;
}

/**
 * A method as Java writes it: `com.example.Parser.parse(java.lang.String)`.
 *
 * A constructor reads as its class's name. A signature that is not DEX, such
 * as an iOS symbol, comes back as it is.
 *
 * @param signature - The method as the engine names it.
 */
export function formatDexSignature(signature: string): string {
  const dex = parseDexSignature(signature);

  if (!dex) {
    return signature;
  }

  const owner = dotted(dex.owner);
  const method = dex.name === '<init>' ? owner.slice(owner.lastIndexOf('.') + 1) : dex.name;
  const params = dex.params ? `(${parameterTypes(dex.params).join(', ')})` : '';

  return `${owner}.${method}${params}`;
}
