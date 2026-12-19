//go:build windows

package main

import (
	"syscall"
	"unsafe"
)

const (
	// DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = (DPI_AWARENESS_CONTEXT)-4
	dpiAwarenessContextPerMonitorAwareV2 = ^uintptr(3)
	processPerMonitorDPIAware            = 2
	monitorDefaultToPrimary              = 1
	swpNoZOrder                          = 0x0004
	swpNoActivate                        = 0x0010
)

type winRect struct {
	Left   int32
	Top    int32
	Right  int32
	Bottom int32
}

type winMonitorInfo struct {
	CbSize    uint32
	RcMonitor winRect
	RcWork    winRect
	DwFlags   uint32
}

var (
	winUser32                         = syscall.NewLazyDLL("user32.dll")
	winShcore                         = syscall.NewLazyDLL("shcore.dll")
	winKernel32                       = syscall.NewLazyDLL("kernel32.dll")
	procSetProcessDpiAwarenessContext = winUser32.NewProc("SetProcessDpiAwarenessContext")
	procSetProcessDPIAware            = winUser32.NewProc("SetProcessDPIAware")
	procSetProcessDpiAwareness        = winShcore.NewProc("SetProcessDpiAwareness")
	procEnumWindows                   = winUser32.NewProc("EnumWindows")
	procGetWindowThreadProcessId      = winUser32.NewProc("GetWindowThreadProcessId")
	procGetClassNameW                 = winUser32.NewProc("GetClassNameW")
	procMonitorFromWindow             = winUser32.NewProc("MonitorFromWindow")
	procGetMonitorInfoW               = winUser32.NewProc("GetMonitorInfoW")
	procGetDpiForWindow               = winUser32.NewProc("GetDpiForWindow")
	procSetWindowPos                  = winUser32.NewProc("SetWindowPos")
	procIsZoomed                      = winUser32.NewProc("IsZoomed")
	procGetCurrentProcessId           = winKernel32.NewProc("GetCurrentProcessId")
)

// enableWindowsDPIAwareness sets Per-Monitor V2 DPI awareness before Wails/WebView2 initializes.
// This matches the standard Wails manifest when cross-compiling with plain `go build`, preventing
// DWM double-scaling, blurry UI, and misaligned native titlebar window controls.
func enableWindowsDPIAwareness() {
	if procSetProcessDpiAwarenessContext.Find() == nil {
		ret, _, _ := procSetProcessDpiAwarenessContext.Call(dpiAwarenessContextPerMonitorAwareV2)
		if ret != 0 {
			return
		}
	}
	if procSetProcessDpiAwareness.Find() == nil {
		hr, _, _ := procSetProcessDpiAwareness.Call(processPerMonitorDPIAware)
		if hr == 0 {
			return
		}
	}
	if procSetProcessDPIAware.Find() == nil {
		_, _, _ = procSetProcessDPIAware.Call()
	}
}

func findOwnWailsWindow() uintptr {
	curPID, _, _ := procGetCurrentProcessId.Call()
	var found uintptr
	cb := syscall.NewCallback(func(hwnd uintptr, _ uintptr) uintptr {
		var pid uint32
		_, _, _ = procGetWindowThreadProcessId.Call(hwnd, uintptr(unsafe.Pointer(&pid)))
		if uintptr(pid) != curPID {
			return 1
		}
		var buf [64]uint16
		n, _, _ := procGetClassNameW.Call(hwnd, uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf)))
		if n > 0 && syscall.UTF16ToString(buf[:n]) == "wailsWindow" {
			found = hwnd
			return 0
		}
		return 1
	})
	_, _, _ = procEnumWindows.Call(cb, 0)
	return found
}

// fitWindowToWorkArea clamps and centers the Studio window strictly inside the active
// monitor's taskbar-safe work area (rcWork) so the native titlebar and window controls
// (_ □ ×) are always on-screen and properly aligned for mouse hit-testing.
func fitWindowToWorkArea(preferredLogicalW, preferredLogicalH int) {
	hwnd := findOwnWailsWindow()
	if hwnd == 0 {
		return
	}
	if zoomed, _, _ := procIsZoomed.Call(hwnd); zoomed != 0 {
		return
	}

	mon, _, _ := procMonitorFromWindow.Call(hwnd, monitorDefaultToPrimary)
	if mon == 0 {
		return
	}
	var mi winMonitorInfo
	mi.CbSize = uint32(unsafe.Sizeof(mi))
	ok, _, _ := procGetMonitorInfoW.Call(mon, uintptr(unsafe.Pointer(&mi)))
	if ok == 0 {
		return
	}

	dpi := uintptr(96)
	if procGetDpiForWindow.Find() == nil {
		if d, _, _ := procGetDpiForWindow.Call(hwnd); d >= 96 {
			dpi = d
		}
	}

	workW := int(mi.RcWork.Right - mi.RcWork.Left)
	workH := int(mi.RcWork.Bottom - mi.RcWork.Top)
	if workW <= 200 || workH <= 200 {
		return
	}

	targetW := int(uintptr(preferredLogicalW) * dpi / 96)
	targetH := int(uintptr(preferredLogicalH) * dpi / 96)

	maxW := workW - 32
	maxH := workH - 32
	if maxW < 640 {
		maxW = workW
	}
	if maxH < 480 {
		maxH = workH
	}
	if targetW > maxW {
		targetW = maxW
	}
	if targetH > maxH {
		targetH = maxH
	}

	x := int(mi.RcWork.Left) + (workW-targetW)/2
	y := int(mi.RcWork.Top) + (workH-targetH)/2
	if x < int(mi.RcWork.Left) {
		x = int(mi.RcWork.Left)
	}
	if y < int(mi.RcWork.Top) {
		y = int(mi.RcWork.Top)
	}

	_, _, _ = procSetWindowPos.Call(
		hwnd,
		0,
		uintptr(x),
		uintptr(y),
		uintptr(targetW),
		uintptr(targetH),
		swpNoZOrder|swpNoActivate,
	)
}
