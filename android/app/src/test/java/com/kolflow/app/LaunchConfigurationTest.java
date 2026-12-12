package com.kolflow.app;

import static org.junit.Assert.assertEquals;

import java.io.File;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.xpath.XPathFactory;
import org.junit.Test;
import org.w3c.dom.Document;

public class LaunchConfigurationTest {
    @Test
    public void launcherAndResourcesIdentifyKolflow() throws Exception {
        var parser = DocumentBuilderFactory.newInstance().newDocumentBuilder();
        Document strings = parser.parse(new File("src/main/res/values/strings.xml"));
        var xpath = XPathFactory.newInstance().newXPath();
        assertEquals("KOLFlow", xpath.evaluate("//string[@name='app_name']", strings));
        assertEquals("com.kolflow.app", xpath.evaluate("//string[@name='package_name']", strings));
        Document manifest = parser.parse(new File("src/main/AndroidManifest.xml"));
        String launcher = "//activity[intent-filter[action/@*[.='android.intent.action.MAIN']"
            + " and category/@*[.='android.intent.category.LAUNCHER']]]";
        assertEquals(".MainActivity", xpath.evaluate(launcher + "/@*[name()='android:name']", manifest));
        assertEquals("true", xpath.evaluate(launcher + "/@*[name()='android:exported']", manifest));
    }
}
