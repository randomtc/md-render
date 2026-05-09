export const TEST_TEXT_MAP = {
  customForm: `# Custom Form Demo

\`\`\`customForm
data:[{"name":"John","age":16},{"name":"Jane","age":25},{"name":"Mike","age":31}]
\`\`\`
`,
  customCard: `# Custom Card Demo

\`\`\`customCard
data:[{"title":"Welcome Card","description":"This is a simple custom card block."},{"title":"Product Card","description":"Use this to validate customCard rendering only."}]
\`\`\`
`,
  mixedMarkdown: `# Mixed Markdown Demo

This paragraph is plain markdown.

## Custom Form Section
\`\`\`customForm
data:[{"name":"Alice","age":19},{"name":"Bob","age":24}]
\`\`\`

## Custom Card Section
\`\`\`customCard
data:[{"title":"Team Notice","description":"Please finish the report by Friday."},{"title":"Release Plan","description":"v1.2 will include plugin improvements."}]
\`\`\`

\`\`\` python
def fibonacci(n):
    """
    Calculate the nth Fibonacci number
    :param n: The position in the Fibonacci sequence (must be a positive integer)
    :return: The value at position n
    """
    if n <= 0:
        return 0
    elif n == 1:
        return 1
    else:
        a, b = 0, 1
        for _ in range(2, n+1):
            a, b = b, a + b
        return b

# Example usage
if __name__ == "__main__":
    num = 10
    print(f"The {num}th Fibonacci number is: {fibonacci(num)}")

    # Print the first 15 Fibonacci numbers
    print("First 15 Fibonacci numbers:")
    for i in range(1, 16):
        print(fibonacci(i), end=" ")
\`\`\`

## Native Markdown
- list item A
- list item B

Inline code: \`const done = true\`
`,
  imagePlaceholder: `# Image Placeholder Demo

Below are markdown image placeholders:

![Avatar Placeholder](https://placehold.co/240x120?text=Avatar)

![Banner Placeholder](https://placehold.co/600x160?text=Banner)

You can stream this case to verify image rendering while typing.
`,
} as const

export type TestCaseKey = keyof typeof TEST_TEXT_MAP
