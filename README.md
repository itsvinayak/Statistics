# Statistics

A static, interactive guide to descriptive statistics. Open [index.html](index.html) directly in a modern browser. All calculations and LaTeX rendering run locally in the browser; datasets are not uploaded or saved. Google Fonts requires an internet connection, but fallback fonts are available offline. The bundled KaTeX renderer and fonts are in `vendor/katex`.

## Topics and methods

- Introduction to statistical applications, descriptive and inferential statistics, populations and samples, data types, and measurement scales.
- Bessel's correction and why sample variance uses `n - 1` degrees of freedom.
- Random variables and the distinction between populations and samples.
- A topic relationship map that links the foundation, dataset, center, position, shape, and paired relationships sections.
- Central tendency: mean, median, and mode, including multimodal datasets.
- Spread: range, variance, standard deviation, and interquartile range.
- Five-number summary: minimum, Q1, median, Q3, and maximum. Quartiles use the median of each half, excluding the overall median for odd-sized datasets.
- Percentiles: linear interpolation at position `(n - 1) * p / 100` in the sorted data. This can differ from the quartile convention above.
- Histogram: equal-width bins; the last bin includes the maximum.
- Skewness: population standardized third central moment or adjusted Fisher-Pearson sample skewness. Sample skewness requires at least three observations; skewness is undefined for constant data.
- Paired data: population or sample covariance and Pearson correlation. X and Y must have equal numbers of observations in matching order; correlation is undefined when either variable is constant.

The population/sample selector changes the appropriate mean notation, variance, standard deviation, skewness, and covariance formulas. Median, mode, quartiles, percentiles, and Pearson correlation use the same calculation in either mode.

## Skills and requirements

To maintain this website, familiarity with HTML, responsive CSS, vanilla JavaScript, basic descriptive statistics, accessibility, and Git/GitHub is useful. No framework, package installation, backend, or build step is required. Node.js is needed only to run the automated checks:

```sh
node --test statistics.test.js
```

## Deploy to GitHub Pages

1. Push the repository to GitHub, keeping `index.html`, `styles.css`, `app.js`, and `vendor/katex` together at their current relative paths.
2. In the repository settings, open **Pages** and select **Deploy from a branch**.
3. Choose the branch and `/ (root)` folder containing the site, then save. GitHub will publish the URL in the Pages settings when deployment finishes.

The site uses relative asset paths and works for both project and user GitHub Pages sites.