import Prism from "@/lib/prism"

// Code is tokenised when the site is built, so no highlighter reaches the reader.
// The token model is prism-react-renderer's (MIT): lines of tokens, each with the chain of
// Prism types it sits in, which the theme in code-block.tsx turns into colours.

export type Token = { types: string[]; content: string; empty?: boolean }

const newlineRe = /\r\n|\r|\n/

const normalizeEmptyLines = (line: Token[]) => {
  if (line.length === 0) line.push({ types: ["plain"], content: "\n", empty: true })
  else if (line.length === 1 && line[0].content === "") {
    line[0].content = "\n"
    line[0].empty = true
  }
}

const appendTypes = (types: string[], add: string | string[]): string[] =>
  types.length > 0 && types[types.length - 1] === add ? types : types.concat(add)

// From prism-react-renderer's normalizeTokens: flatten Prism's nested tokens into lines
function normalizeTokens(tokens: Array<Prism.Token | string>): Token[][] {
  const typeArrStack: string[][] = [[]]
  const tokenArrStack = [tokens]
  const tokenArrIndexStack = [0]
  const tokenArrSizeStack = [tokens.length]
  let i = 0
  let stackIndex = 0
  let currentLine: Token[] = []
  const acc = [currentLine]
  while (stackIndex > -1) {
    while ((i = tokenArrIndexStack[stackIndex]++) < tokenArrSizeStack[stackIndex]) {
      let content: any
      let types = typeArrStack[stackIndex]
      const token = tokenArrStack[stackIndex][i]
      if (typeof token === "string") {
        types = stackIndex > 0 ? types : ["plain"]
        content = token
      } else {
        types = appendTypes(types, token.type)
        if (token.alias) types = appendTypes(types, token.alias)
        content = token.content
      }
      if (typeof content !== "string") {
        stackIndex++
        typeArrStack.push(types)
        tokenArrStack.push(content)
        tokenArrIndexStack.push(0)
        tokenArrSizeStack.push(content.length)
        continue
      }
      const split = content.split(newlineRe)
      currentLine.push({ types, content: split[0] })
      for (let j = 1; j < split.length; j++) {
        normalizeEmptyLines(currentLine)
        acc.push((currentLine = []))
        currentLine.push({ types, content: split[j] })
      }
    }
    stackIndex--
    typeArrStack.pop()
    tokenArrStack.pop()
    tokenArrIndexStack.pop()
    tokenArrSizeStack.pop()
  }
  normalizeEmptyLines(currentLine)
  return acc
}

export function tokenize(code: string, language: string): Token[][] {
  const grammar = Prism.languages[language]
  if (!grammar) return normalizeTokens([code])
  const env: any = { code, grammar, language, tokens: [] }
  Prism.hooks.run("before-tokenize", env)
  env.tokens = Prism.tokenize(code, grammar)
  Prism.hooks.run("after-tokenize", env)
  return normalizeTokens(env.tokens)
}
