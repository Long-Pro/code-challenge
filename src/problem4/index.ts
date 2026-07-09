export const sum_to_n_a = (n: number): number => {
  // O(n)
  // the simplest way - iterative approach

  let sum = 0
  for (let i = 1; i <= n; i++) {
    sum += i
  }
  return sum
}

export const sum_to_n_b = (n: number): number => {
  // O(1)
  // the best way - the mathematical formula

  const sum = ((1 + n) * (n - 1 + 1)) / 2
  return sum
}

export const sum_to_n_c = (n: number): number => {
  // O(n)
  // recursive approach

  if (n <= 1) return n
  return n + sum_to_n_c(n - 1)
}

// test
const sum1 = sum_to_n_a(3)
const sum2 = sum_to_n_b(3)
const sum3 = sum_to_n_c(3)

console.log({ sum1, sum2, sum3 })
// run the test: npx tsx src/problem4/index.ts
