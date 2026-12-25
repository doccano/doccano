# Internationalization (i18n)

Internationalization allows for the text content of an application to be translated across multiple languages without changing the source code. This is done by extracting each piece of text content into a generic template for each supported language.

## React translations

The React application uses react-i18next. Translation files are under `frontend-react/src/locales`. Update the matching locale files when adding a translation key. The English text supplied to `t()` is the default for React UI strings.
