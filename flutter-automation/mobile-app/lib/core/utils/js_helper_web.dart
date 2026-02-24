import 'dart:js' as js;

bool isGoogleMapsReady() {
  try {
    return js.context.hasProperty('google') &&
        (js.context['google'] as js.JsObject).hasProperty('maps');
  } catch (e) {
    return false;
  }
}
