/**
 * Supported programming languages for Perz.
 * Each entry defines:
 * - id: value sent to the backend and stored in MongoDB
 * - label: human-readable name shown in the UI dropdown
 * - monacoLang: language identifier expected by Monaco Editor
 * - boilerplate: default starter code shown when switching languages
 */
export const LANGUAGES = [
  {
    id: "javascript",
    label: "JavaScript (Node.js)",
    monacoLang: "javascript",
    boilerplate: `// Welcome to Perz Code Editor!
function greet(name) {
  return "Hello, " + name + "!";
}

console.log(greet("World"));
`,
  },
  {
    id: "python",
    label: "Python 3",
    monacoLang: "python",
    boilerplate: `# Welcome to Perz Code Editor!
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))
`,
  },
  {
    id: "cpp",
    label: "C++ (GCC)",
    monacoLang: "cpp",
    boilerplate: `// Welcome to Perz Code Editor!
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}
`,
  },
  {
    id: "c",
    label: "C (GCC)",
    monacoLang: "c",
    boilerplate: `// Welcome to Perz Code Editor!
#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}
`,
  },
  {
    id: "java",
    label: "Java (OpenJDK)",
    monacoLang: "java",
    boilerplate: `// Welcome to Perz Code Editor!
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
`,
  },
];

/**
 * Helper function to look up language details by id.
 * Falls back to JavaScript if the language id is not found.
 */
export const getLanguageConfig = (langId) => {
  return LANGUAGES.find((lang) => lang.id === langId) || LANGUAGES[0];
};
