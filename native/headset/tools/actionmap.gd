extends SceneTree
## Rewrites app/openxr_action_map.tres from Godot's default map, without the palm pose:
##
##     godot --headless --path native/headset/app -s ../tools/actionmap.gd
##
## Godot's default map binds a palm pose to .../input/grip_surface/pose in every profile. A runtime that does not know that path
## refuses the whole profile's bindings, and then no controller is tracked and no button arrives (seen with Monado). The app
## points with the aim pose and never uses the palm, so the palm is left out. The simple controller's profile is added.

func _init() -> void:
	var map := OpenXRActionMap.new()
	map.create_default_action_sets()
	for set in map.action_sets:
		for action in (set as OpenXRActionSet).actions.duplicate():
			if (action as OpenXRAction).resource_name == "palm_pose": (set as OpenXRActionSet).remove_action(action)
	var dropped := 0
	for profile in map.interaction_profiles:
		var kept := []
		for binding in (profile as OpenXRInteractionProfile).bindings:
			if String((binding as OpenXRIPBinding).binding_path).contains("grip_surface") or (binding as OpenXRIPBinding).action == null or (binding as OpenXRIPBinding).action.resource_name == "palm_pose": dropped += 1
			else: kept.append(binding)
		(profile as OpenXRInteractionProfile).bindings = kept
	# the simplest controller every runtime knows, for one that offers nothing else: point, press, and the menu button
	var named := {}
	for set in map.action_sets:
		for action in (set as OpenXRActionSet).actions: named[(action as OpenXRAction).resource_name] = action
	var simple := OpenXRInteractionProfile.new()
	simple.interaction_profile_path = "/interaction_profiles/khr/simple_controller"
	var binds := []
	for pair in [["default_pose", "input/aim/pose"], ["aim_pose", "input/aim/pose"], ["grip_pose", "input/grip/pose"], ["trigger_click", "input/select/click"], ["menu_button", "input/menu/click"], ["haptic", "output/haptic"]]:
		for hand in ["left", "right"]:
			var b := OpenXRIPBinding.new()
			b.action = named[pair[0]]
			b.binding_path = "/user/hand/%s/%s" % [hand, pair[1]]
			binds.append(b)
	simple.bindings = binds
	map.add_interaction_profile(simple)
	var err := ResourceSaver.save(map, "res://openxr_action_map.tres")
	print("action map written (%d): %d palm bindings left out, profiles: %s" % [err, dropped, ", ".join(map.interaction_profiles.map(func(p: OpenXRInteractionProfile) -> String: return p.interaction_profile_path.get_file()))])
	quit(err)
