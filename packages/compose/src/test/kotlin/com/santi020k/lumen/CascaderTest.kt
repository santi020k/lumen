// cspell:words unselectable
package com.santi020k.lumen

import org.junit.Assert.*
import org.junit.Test

class CascaderTest {
    @Test fun selectsOnlyEnabledSelectableLeaves() {
        val model = LumenCascaderModel(listOf(LumenTreeNode("r", "Root"), LumenTreeNode("l", "Leaf", "r"),
            LumenTreeNode("no", "No", selectable = false), LumenTreeNode("d", "Disabled", disabled = true), LumenTreeNode("x", "Inherited", "d")))
        val host = listOf("unknown")
        listOf("r", "no", "d", "x", "missing").forEach {
            assertFalse(model.canSelect(it)); assertSame(host, model.selecting(it, host))
        }
        assertEquals(listOf("r", "l"), model.selecting("l", host))
        assertTrue(model.isPathValid(listOf("r", "l")))
        listOf(listOf("l"), listOf("r", "unknown"), listOf("l", "r")).forEach { assertFalse(model.isPathValid(it)) }
    }
    @Test fun invalidGraphFailsClosed() {
        val model = LumenCascaderModel(listOf(LumenTreeNode("a", "", "a")))
        assertFalse(model.canSelect("a")); assertFalse(model.isPathValid(listOf("a")))
        assertEquals(listOf("host"), model.selecting("a", listOf("host")))
    }
    @Test fun optionPressesBrowseChooseOrStayBlocked() {
        val model = LumenCascaderModel(listOf(LumenTreeNode("r", "Root"), LumenTreeNode("l", "Leaf", "r"),
            LumenTreeNode("no", "No", "r", selectable = false), LumenTreeNode("d", "Disabled", disabled = true),
            LumenTreeNode("x", "Inherited", "d")))
        val host = listOf("unknown")
        assertEquals(LumenCascaderAction.Browse("r"), model.action("r", host, enabled = true, readOnly = false))
        assertEquals(LumenCascaderAction.Choose(listOf("r", "l")), model.action("l", host, enabled = true, readOnly = false))
        // Read-only cascaders browse but cannot choose.
        assertEquals(LumenCascaderAction.Browse("r"), model.action("r", host, enabled = true, readOnly = true))
        assertEquals(LumenCascaderAction.Blocked, model.action("l", host, enabled = true, readOnly = true))
        // Disabled cascaders, disabled branches, unselectable leaves, and unknown IDs do nothing.
        listOf("r", "l").forEach { assertEquals(LumenCascaderAction.Blocked, model.action(it, host, enabled = false, readOnly = false)) }
        listOf("d", "x", "no", "missing").forEach {
            assertEquals(LumenCascaderAction.Blocked, model.action(it, host, enabled = true, readOnly = false))
        }
        val invalid = LumenCascaderModel(listOf(LumenTreeNode("a", "", "a")))
        assertEquals(LumenCascaderAction.Blocked, invalid.action("a", host, enabled = true, readOnly = false))
    }
    @Test fun triggerOpensOnlyWhileEnabledAndDisablingHidesThePanel() {
        assertTrue(lumenCascaderToggled(open = false, enabled = true))
        assertFalse(lumenCascaderToggled(open = true, enabled = true))
        assertFalse(lumenCascaderToggled(open = false, enabled = false))
        assertFalse(lumenCascaderToggled(open = true, enabled = false))
        assertTrue(lumenCascaderPanelVisible(open = true, enabled = true))
        assertFalse(lumenCascaderPanelVisible(open = true, enabled = false))
        assertFalse(lumenCascaderPanelVisible(open = false, enabled = true))
    }
}
