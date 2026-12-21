#!/bin/sh
# Minimal Gradle wrapper launcher: runs gradle/wrapper/gradle-wrapper.jar with the
# version in gradle/wrapper/gradle-wrapper.properties (Gradle 8.11.1).
APP_HOME=$(cd "$(dirname "$0")" && pwd -P)
if [ -n "$JAVA_HOME" ]; then JAVACMD="$JAVA_HOME/bin/java"; else JAVACMD=java; fi
exec "$JAVACMD" -Xmx2048m -classpath "$APP_HOME/gradle/wrapper/gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain "$@"
